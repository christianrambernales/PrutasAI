import {
  type CompiledModel,
  getGlobalLiteRt,
  getGlobalLiteRtPromise,
  loadAndCompile,
  loadLiteRt,
  Tensor,
} from '@litertjs/core';
import type { SupportedCrop } from '../config/cropMatrix';
import manifest from './manifest.json';
import { getModelMinConfidence, type Manifest } from './manifest';
import { bundledModels } from './bundledModels';
import type {
  DiseaseInferenceResult,
  FruitInferenceResult,
  OnDeviceInferenceRunner,
} from './runner';
import { decodeFruitClassification, decodeYoloDetection, type NormalizedBBox } from './yolo';

const WASM_BASE_URL = '/litert-wasm/';

let liteRtInitPromise: Promise<void> | null = null;
const compiledCache = new Map<string, Promise<CompiledModel>>();

async function ensureLiteRt(): Promise<void> {
  if (getGlobalLiteRt()) return;
  const existing = getGlobalLiteRtPromise();
  if (existing) {
    await existing;
    return;
  }
  if (!liteRtInitPromise) {
    liteRtInitPromise = (async () => {
      try {
        await loadLiteRt(WASM_BASE_URL);
      } catch (err) {
        if (getGlobalLiteRt()) return;
        const pending = getGlobalLiteRtPromise();
        if (pending) {
          await pending;
          return;
        }
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('already loading')) return;
        await loadLiteRt(WASM_BASE_URL, { threads: false });
      }
    })();
  }
  await liteRtInitPromise;
}

function resolveBundledUrl(filename: string): string {
  const asset = bundledModels[filename] as unknown;
  if (typeof asset === 'string' && asset.length > 0) return asset;
  if (asset && typeof asset === 'object' && 'uri' in asset && typeof (asset as { uri?: unknown }).uri === 'string') {
    return (asset as { uri: string }).uri;
  }
  throw new Error(`Bundled model URL for "${filename}" could not be resolved.`);
}

async function getModel(filename: string): Promise<CompiledModel> {
  const cached = compiledCache.get(filename);
  if (cached) return cached;

  const promise = (async () => {
    await ensureLiteRt();
    const url = resolveBundledUrl(filename);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch bundled model "${filename}" (${response.status}).`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    return loadAndCompile(bytes, { accelerator: 'wasm' });
  })();

  compiledCache.set(filename, promise);
  promise.catch(() => compiledCache.delete(filename));
  return promise;
}

function loadHtmlImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode photo for on-device analysis.'));
    img.src = uri;
  });
}

interface PreprocessedImage {
  tensor: Float32Array;
  padXNorm: number;
  padYNorm: number;
  contentWNorm: number;
  contentHNorm: number;
}

function imageToNchwFloat32(
  img: HTMLImageElement,
  size: number,
  mode: 'center-crop' | 'letterbox',
): PreprocessedImage {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  let padXNorm = 0;
  let padYNorm = 0;
  let contentWNorm = 1;
  let contentHNorm = 1;

  if (mode === 'center-crop') {
    const side = Math.min(srcW, srcH);
    const sx = Math.max(0, (srcW - side) / 2);
    const sy = Math.max(0, (srcH - side) / 2);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  } else {
    ctx.fillStyle = 'rgb(114, 114, 114)';
    ctx.fillRect(0, 0, size, size);
    const scale = Math.min(size / srcW, size / srcH);
    const dw = Math.round(srcW * scale);
    const dh = Math.round(srcH * scale);
    const dx = Math.floor((size - dw) / 2);
    const dy = Math.floor((size - dh) / 2);
    ctx.drawImage(img, 0, 0, srcW, srcH, dx, dy, dw, dh);
    padXNorm = dx / size;
    padYNorm = dy / size;
    contentWNorm = dw / size;
    contentHNorm = dh / size;
  }

  const { data } = ctx.getImageData(0, 0, size, size);
  const planeSize = size * size;
  const tensor = new Float32Array(3 * planeSize);
  for (let i = 0; i < planeSize; i++) {
    const rgbaIdx = i * 4;
    tensor[i] = data[rgbaIdx] / 255;
    tensor[planeSize + i] = data[rgbaIdx + 1] / 255;
    tensor[2 * planeSize + i] = data[rgbaIdx + 2] / 255;
  }
  return { tensor, padXNorm, padYNorm, contentWNorm, contentHNorm };
}

function unletterbox(box: NormalizedBBox, prep: PreprocessedImage): NormalizedBBox {
  const x = Math.max(0, Math.min(1, (box.x - prep.padXNorm) / prep.contentWNorm));
  const y = Math.max(0, Math.min(1, (box.y - prep.padYNorm) / prep.contentHNorm));
  const width = Math.max(0, Math.min(1 - x, box.width / prep.contentWNorm));
  const height = Math.max(0, Math.min(1 - y, box.height / prep.contentHNorm));
  return { x, y, width, height, score: box.score };
}

function renderAttentionHeatmapUri(boxes: NormalizedBBox[]): string | null {
  if (boxes.length === 0) return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (const box of boxes) {
    const cx = (box.x + box.width / 2) * size;
    const cy = (box.y + box.height / 2) * size;
    const radius = Math.max(28, Math.max(box.width, box.height) * size * 0.9);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, 'rgba(220, 38, 38, 1)');
    grad.addColorStop(0.35, 'rgba(234, 88, 12, 0.85)');
    grad.addColorStop(0.65, 'rgba(250, 204, 21, 0.55)');
    grad.addColorStop(0.85, 'rgba(34, 197, 94, 0.25)');
    grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return canvas.toDataURL('image/png');
}

async function runModel(
  filename: string,
  inputData: Float32Array,
  shape: [number, number, number, number],
): Promise<Float32Array> {
  const model = await getModel(filename);
  const inputTensor = new Tensor(inputData, shape);
  let outputs: Tensor[] = [];
  try {
    outputs = await model.run(inputTensor);
    const out = outputs[0];
    if (!out) {
      throw new Error(`Model "${filename}" returned no output tensors.`);
    }
    const hostTensor = out.accelerator === 'wasm' ? out : await out.moveTo('wasm');
    const typed = hostTensor.toTypedArray();
    const result = typed instanceof Float32Array
      ? new Float32Array(typed)
      : Float32Array.from(typed as ArrayLike<number>);
    if (hostTensor !== out) hostTensor.delete();
    return result;
  } finally {
    inputTensor.delete();
    for (const out of outputs) {
      if (!out.deleted) out.delete();
    }
  }
}

export const onDeviceInferenceRunner: OnDeviceInferenceRunner = {
  available: typeof window !== 'undefined' && typeof document !== 'undefined',

  async predictFruit(imageUri: string): Promise<FruitInferenceResult> {
    const img = await loadHtmlImage(imageUri);
    const prep = imageToNchwFloat32(img, 224, 'center-crop');
    const output = await runModel('fruit_detector_v1.tflite', prep.tensor, [1, 3, 224, 224]);
    const decoded = decodeFruitClassification(output);
    return {
      fruit: decoded.fruit,
      confidence: decoded.confidence,
    };
  },

  async predictDisease(imageUri: string, crop: SupportedCrop): Promise<DiseaseInferenceResult> {
    const img = await loadHtmlImage(imageUri);
    const prep = imageToNchwFloat32(img, 640, 'letterbox');
    const output = await runModel('disease_detector_v1.tflite', prep.tensor, [1, 3, 640, 640]);
    const threshold = getModelMinConfidence(manifest as Manifest, 'disease_detector');
    const decoded = decodeYoloDetection(output, crop, {
      diseaseConfidenceThreshold: threshold,
    });
    const unboxed = decoded.boxes.map(box => unletterbox(box, prep));
    const topBox = unboxed[0] ?? null;
    return {
      diseaseClass: decoded.diseaseClass,
      confidence: decoded.confidence,
      bbox: topBox ? { x: topBox.x, y: topBox.y, width: topBox.width, height: topBox.height } : null,
      boxes: unboxed.map(({ x, y, width, height }) => ({ x, y, width, height })),
      gradCamUri: renderAttentionHeatmapUri(unboxed),
      uncertain: decoded.uncertain,
    };
  },
};
