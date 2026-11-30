import {
  DISEASE_CONFIDENCE_THRESHOLD,
  FRUIT_CONFIDENCE_THRESHOLD,
} from '../config/cropMatrix';

/**
 * Legacy build-contract role IDs preserved for backward compatibility with
 * `scripts/model-contract.mjs`, `resolveModelRegistry`, and existing status tests
 * (Spec Sections 6.2 & 10.13).
 *
 * For the active Thesis 2 two-model pipeline (without variety classification
 * outputs per C2 & C10), use `THESIS_PIPELINE_STAGES` / `ThesisPipelineStage`.
 */
export const MODEL_ROLE_IDS = [
  'fruit_detector',
  'disease_detector',
] as const;

export type ModelRoleId = typeof MODEL_ROLE_IDS[number];
export type SupportedFruit = 'banana' | 'mango' | 'papaya';
export type ModelStage = 1 | 2;

export const THESIS_PIPELINE_STAGE_IDS = [
  'fruit_detector',
  'disease_detector',
] as const;

export type ThesisPipelineStageId = typeof THESIS_PIPELINE_STAGE_IDS[number];

export interface ThesisPipelineStage {
  id: ThesisPipelineStageId;
  order: 1 | 2 | 3 | 4;
  kind: 'model' | 'explainability' | 'rule';
  titleEn: string;
  titleFil: string;
  descriptionEn: string;
  descriptionFil: string;
  confidenceThreshold?: number;
}

export const THESIS_PIPELINE_STAGES: readonly ThesisPipelineStage[] = [
  {
    id: 'fruit_detector',
    order: 1,
    kind: 'model',
    titleEn: 'Fruit Detector',
    titleFil: 'Tagapagsuri ng Prutas',
    descriptionEn:
      'Confirms whether the photo shows banana, mango, or papaya using a 90% confidence gate before disease screening.',
    descriptionFil:
      'Tinitiyak kung saging, mangga, o papaya ang nasa larawan gamit ang 90% confidence gate bago ang pagsusuri ng sakit.',
    confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
  },
  {
    id: 'disease_detector',
    order: 2,
    kind: 'model',
    titleEn: 'Disease Detector',
    titleFil: 'Tagatukoy ng Sakit',
    descriptionEn:
      'Screens verified fruit photos against the supported disease classes for that crop using an 80% confidence gate.',
    descriptionFil:
      'Sinusuri ang napatunayang larawan ng prutas laban sa mga sinusuportahang sakit para sa pananim na iyon gamit ang 80% confidence gate.',
    confidenceThreshold: DISEASE_CONFIDENCE_THRESHOLD,
  },
] as const;
export type TensorDType =
  | 'bfloat16'
  | 'bool'
  | 'complex128'
  | 'complex64'
  | 'float16'
  | 'float32'
  | 'float64'
  | 'int4'
  | 'int8'
  | 'int16'
  | 'int32'
  | 'int64'
  | 'string'
  | 'uint4'
  | 'uint8'
  | 'uint16'
  | 'uint32'
  | 'uint64';

export interface ModelTensor {
  name: string;
  shape: number[];
  dtype: TensorDType;
}

export interface ModelSignature {
  key: string;
  inputs: Record<string, string>;
  outputs: Record<string, string>;
}

export interface ModelEntry {
  id: string;
  stage?: number;
  file: string;
  sha256: string;
  version: string;
  min_confidence: number;
  /** Present on validated source manifests; optional for existing app fixtures. */
  fruits?: SupportedFruit[];
}

/** Strict source-manifest type accepted by scripts/model-contract.mjs. */
export interface SourceModelEntry extends Omit<ModelEntry, 'fruits'> {
  id: ModelRoleId;
  stage?: ModelStage;
  fruits: SupportedFruit[];
}

export interface SourceManifest {
  manifest_version: 1;
  models: SourceModelEntry[];
}

export interface ModelApprovalRecord {
  id: ModelRoleId;
  file: string;
  version: string;
  sha256: string;
  fruits: SupportedFruit[];
  min_confidence: number;
  status: 'owner_approved';
  approved_by: string;
  approved_at: string;
  inputs: ModelTensor[];
  outputs: ModelTensor[];
  signatures: ModelSignature[];
  label_mapping: {
    output_name: string;
    index_to_label: string[];
  };
}

export interface ModelApprovalRegistry {
  schema_version: 1;
  approvals: ModelApprovalRecord[];
}

export interface Manifest {
  manifest_version: number;
  models: ModelEntry[];
}

/** Build output from scripts/sync-models.mjs; this proves artifact validation only. */
export interface VerifiedModelMetadata {
  id: string;
  stage?: number;
  file: string;
  version: string;
  sha256: string;
  fruits: SupportedFruit[];
}

/** Generated build-validation record. It does not establish inference readiness. */
export interface VerifiedModels {
  manifest_version: number;
  validation_status: string;
  inference_status: string;
  models: VerifiedModelMetadata[];
}

/**
 * Returns the configured min_confidence threshold for a model role from the
 * manifest, falling back to the app default (90% fruit, 80% disease).
 */
export function getModelMinConfidence(manifest: Manifest, roleId: ModelRoleId): number {
  const entry = manifest.models.find(model => model.id === roleId);
  if (entry && typeof entry.min_confidence === 'number' && Number.isFinite(entry.min_confidence)) {
    return entry.min_confidence;
  }
  return roleId === 'fruit_detector' ? FRUIT_CONFIDENCE_THRESHOLD : DISEASE_CONFIDENCE_THRESHOLD;
}
