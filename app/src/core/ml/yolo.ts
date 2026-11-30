import {
  DISEASE_CONFIDENCE_THRESHOLD,
  type DiseaseClassKey,
  isSupportedCrop,
  isValidClassForCrop,
  type SupportedCrop,
} from '../config/cropMatrix';

export const YOLO_FRUIT_LABELS = ['mango', 'papaya'] as const;

export const YOLO_DISEASE_LABELS: readonly DiseaseClassKey[] = [
  'anthracnose',
  'black_spot',
  'fruit_rot',
  'ring_spot',
  'scab',
  'stem_end_rot',
  'healthy',
] as const;

export interface DecodedFruitClassification {
  fruit: SupportedCrop | null;
  confidence: number;
  probabilities: Record<string, number>;
}

export interface NormalizedBBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
}

export interface DecodedYoloDetection {
  diseaseClass: DiseaseClassKey;
  confidence: number | null;
  bbox: { x: number; y: number; width: number; height: number } | null;
  boxes: NormalizedBBox[];
  uncertain: boolean;
}

interface CandidateBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  widthNorm: number;
  heightNorm: number;
  score: number;
  diseaseClass: DiseaseClassKey;
}

function softmax(values: ArrayLike<number>): number[] {
  const n = values.length;
  if (n === 0) return [];
  let maxVal = -Infinity;
  for (let i = 0; i < n; i++) {
    if (values[i] > maxVal) maxVal = values[i];
  }
  const exps = new Array<number>(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const e = Math.exp(values[i] - maxVal);
    exps[i] = e;
    sum += e;
  }
  if (sum <= 0 || !Number.isFinite(sum)) return exps.map(() => 0);
  return exps.map(e => e / sum);
}

function isProbabilityVector(values: ArrayLike<number>): boolean {
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isFinite(v) || v < 0 || v > 1) return false;
    sum += v;
  }
  return Math.abs(sum - 1) < 0.02;
}

/**
 * Decodes `[1, N]` classification logits or probabilities from `fruit_detector_v1.tflite`.
 */
export function decodeFruitClassification(
  raw: ArrayLike<number>,
  labels: readonly string[] = YOLO_FRUIT_LABELS,
): DecodedFruitClassification {
  const probs = isProbabilityVector(raw) ? Array.from(raw) : softmax(raw);
  const probabilities: Record<string, number> = {};
  let bestIdx = -1;
  let bestProb = -1;

  for (let i = 0; i < labels.length && i < probs.length; i++) {
    const label = labels[i].trim().toLowerCase();
    const prob = probs[i] ?? 0;
    probabilities[label] = prob;
    if (prob > bestProb) {
      bestProb = prob;
      bestIdx = i;
    }
  }

  const bestLabel = bestIdx >= 0 ? labels[bestIdx].trim().toLowerCase() : '';
  return {
    fruit: isSupportedCrop(bestLabel) ? bestLabel : null,
    confidence: bestProb > 0 ? bestProb : 0,
    probabilities,
  };
}

function iou(a: CandidateBox, b: CandidateBox): number {
  const ix1 = Math.max(a.x1, b.x1);
  const iy1 = Math.max(a.y1, b.y1);
  const ix2 = Math.min(a.x2, b.x2);
  const iy2 = Math.min(a.y2, b.y2);
  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  if (inter <= 0) return 0;
  const areaA = Math.max(0, a.x2 - a.x1) * Math.max(0, a.y2 - a.y1);
  const areaB = Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
  const union = areaA + areaB - inter;
  return union > 0 ? inter / union : 0;
}

/**
 * Decodes `[1, 4 + C, N]` (e.g. `[1, 11, 8400]`) YOLO11 detection output
 * for a given crop, filtering to valid disease classes for that crop.
 */
export function decodeYoloDetection(
  raw: ArrayLike<number>,
  crop: SupportedCrop,
  options: {
    numBoxes?: number;
    labels?: readonly DiseaseClassKey[];
    inputSize?: number;
    candidateThreshold?: number;
    diseaseConfidenceThreshold?: number;
    iouThreshold?: number;
  } = {},
): DecodedYoloDetection {
  const labels = options.labels ?? YOLO_DISEASE_LABELS;
  const numClasses = labels.length;
  const numBoxes = options.numBoxes ?? Math.floor(raw.length / (4 + numClasses));
  const inputSize = options.inputSize ?? 640;
  const candidateThreshold = options.candidateThreshold ?? 0.25;
  const diseaseThreshold = options.diseaseConfidenceThreshold ?? DISEASE_CONFIDENCE_THRESHOLD;
  const iouThreshold = options.iouThreshold ?? 0.45;

  if (numBoxes <= 0 || raw.length < (4 + numClasses) * numBoxes) {
    return { diseaseClass: 'healthy', confidence: null, bbox: null, boxes: [], uncertain: true };
  }

  // Detect whether coordinates are normalized [0..1] or pixel [0..inputSize].
  let maxCoord = 0;
  const sampleLimit = Math.min(numBoxes, 64);
  for (let b = 0; b < sampleLimit; b++) {
    maxCoord = Math.max(maxCoord, Math.abs(raw[2 * numBoxes + b]), Math.abs(raw[3 * numBoxes + b]));
  }
  const normalizedCoords = maxCoord <= 2.0;

  const candidates: CandidateBox[] = [];
  for (let b = 0; b < numBoxes; b++) {
    let bestClassIdx = -1;
    let bestScore = -1;
    for (let c = 0; c < numClasses; c++) {
      const score = raw[(4 + c) * numBoxes + b];
      if (score > bestScore) {
        bestScore = score;
        bestClassIdx = c;
      }
    }
    if (bestClassIdx < 0 || bestScore < candidateThreshold) continue;
    const diseaseClass = labels[bestClassIdx];
    if (!isValidClassForCrop(crop, diseaseClass)) continue;

    const cx = raw[0 * numBoxes + b];
    const cy = raw[1 * numBoxes + b];
    const w = raw[2 * numBoxes + b];
    const h = raw[3 * numBoxes + b];
    const scale = normalizedCoords ? 1 : 1 / inputSize;
    const wNorm = Math.max(0, Math.min(1, w * scale));
    const hNorm = Math.max(0, Math.min(1, h * scale));
    const cxNorm = cx * scale;
    const cyNorm = cy * scale;

    candidates.push({
      x1: cxNorm - wNorm / 2,
      y1: cyNorm - hNorm / 2,
      x2: cxNorm + wNorm / 2,
      y2: cyNorm + hNorm / 2,
      widthNorm: wNorm,
      heightNorm: hNorm,
      score: bestScore,
      diseaseClass,
    });
  }

  if (candidates.length === 0) {
    return {
      diseaseClass: 'healthy',
      confidence: null,
      bbox: null,
      boxes: [],
      uncertain: true,
    };
  }

  candidates.sort((a, b) => b.score - a.score);
  const kept: CandidateBox[] = [];
  for (const box of candidates) {
    if (!kept.some(prev => prev.diseaseClass === box.diseaseClass && iou(prev, box) > iouThreshold)) {
      kept.push(box);
    }
  }

  const top = kept[0];
  const topBoxes: NormalizedBBox[] = kept
    .filter(b => b.diseaseClass === top.diseaseClass)
    .map(b => ({
      x: Math.max(0, Math.min(1, b.x1)),
      y: Math.max(0, Math.min(1, b.y1)),
      width: b.widthNorm,
      height: b.heightNorm,
      score: b.score,
    }));

  return {
    diseaseClass: top.diseaseClass,
    confidence: top.score,
    bbox:
      top.diseaseClass === 'healthy'
        ? null
        : {
            x: Math.max(0, Math.min(1, top.x1)),
            y: Math.max(0, Math.min(1, top.y1)),
            width: top.widthNorm,
            height: top.heightNorm,
          },
    boxes: top.diseaseClass === 'healthy' ? [] : topBoxes,
    uncertain: top.score < diseaseThreshold,
  };
}
