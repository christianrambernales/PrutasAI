import type { DiseaseClassKey, SupportedCrop } from '../config/cropMatrix';

export interface FruitInferenceResult {
  fruit: SupportedCrop | null;
  confidence: number;
}

export interface DiseaseInferenceResult {
  diseaseClass: DiseaseClassKey;
  confidence: number | null;
  bbox: { x: number; y: number; width: number; height: number } | null;
  boxes?: Array<{ x: number; y: number; width: number; height: number }>;
  gradCamUri: string | null;
  uncertain: boolean;
}

export interface OnDeviceInferenceRunner {
  readonly available: boolean;
  predictFruit(imageUri: string): Promise<FruitInferenceResult>;
  predictDisease(imageUri: string, crop: SupportedCrop): Promise<DiseaseInferenceResult>;
}

/** Fallback stub; Metro resolves `runner.web.ts` on Web and `runner.native.ts` on native. */
export const onDeviceInferenceRunner: OnDeviceInferenceRunner = {
  available: false,
  async predictFruit() {
    throw new Error('On-device LiteRT inference is not available on this platform.');
  },
  async predictDisease() {
    throw new Error('On-device LiteRT inference is not available on this platform.');
  },
};
