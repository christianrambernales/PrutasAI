import {
  DISEASE_CONFIDENCE_THRESHOLD,
  type DiseaseClassKey,
  FRUIT_CONFIDENCE_THRESHOLD,
  getTemplateForClass,
  isSupportedCrop,
  isValidClassForCrop,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import { computeLesionPercent } from '../../core/severity';

export interface InferenceOutput {
  fruitKey: SupportedCrop | null;
  fruitConf: number | null;
  diseaseKey: DiseaseClassKey | null;
  diseaseConf: number | null;
  diseaseUncertain?: boolean;
  bbox: { x?: number; y?: number; width: number; height: number } | null;
  boxes?: Array<{ x: number; y: number; width: number; height: number }>;
  fruitBbox: { x?: number; y?: number; width: number; height: number } | null;
  gradCamUri: string | null;
}

export function getInferenceLesionPercent(inf: InferenceOutput | null | undefined): number | null {
  if (!inf) return null;
  const boxes =
    inf.boxes && inf.boxes.length > 0
      ? inf.boxes
      : inf.bbox
        ? [{ x: inf.bbox.x ?? 0, y: inf.bbox.y ?? 0, width: inf.bbox.width, height: inf.bbox.height }]
        : [];
  return computeLesionPercent(boxes, inf.fruitBbox);
}

export type ScanPhase =
  | 'capturing'
  | 'reviewing'
  | 'detecting'
  | 'unsupported-fruit'
  | 'result-disease'
  | 'result-awareness'
  | 'result-healthy'
  | 'no-model'
  | 'error';

export type DistanceStatus = 'optimal' | 'too-close' | 'too-far';
export type LightingStatus = 'good' | 'low-light' | 'harsh';
export type BlurStatus = 'sharp' | 'blurry';

export interface ScanMachineState {
  phase: ScanPhase;
  distance: DistanceStatus;
  lighting: LightingStatus;
  blur: BlurStatus;
  canCapture: boolean;
  stagedUri: string | null;
  selectedFruit: SupportedCrop | null;
  inference: InferenceOutput | null;
  errorMessage: string | null;
  savedScanId: string | null;
}

export type ScanMachineAction =
  | { type: 'SET_DISTANCE'; distance: DistanceStatus }
  | { type: 'SET_LIGHTING'; lighting: LightingStatus }
  | { type: 'SET_BLUR'; blur: BlurStatus }
  | { type: 'PHOTO_CAPTURED'; uri: string }
  | { type: 'RUN_DETECTION'; canRunInference: boolean }
  | {
      type: 'DETECTION_COMPLETE';
      fruit: SupportedCrop | string | null;
      fruitConfidence: number | null;
      confidenceThreshold?: number;
      diseaseClass?: DiseaseClassKey | string | null;
      diseaseConfidence?: number | null;
      diseaseConfidenceThreshold?: number;
      bbox?: { x?: number; y?: number; width: number; height: number } | null;
      boxes?: Array<{ x: number; y: number; width: number; height: number }>;
      fruitBbox?: { x?: number; y?: number; width: number; height: number } | null;
      gradCamUri?: string | null;
    }
  | { type: 'DETECTION_FAILED'; error?: string }
  | { type: 'SELECT_MANUAL_FRUIT'; fruit: SupportedCrop }
  | { type: 'SAVE_SCAN'; scanId: string }
  | { type: 'DISCARD_SCAN' }
  | { type: 'RETAKE' }
  | { type: 'BACK' }
  | { type: 'RESET' };

export function initialScanMachineState(overrides: Partial<ScanMachineState> = {}): ScanMachineState {
  const phase: ScanPhase = overrides.phase ?? 'capturing';
  const distance: DistanceStatus = overrides.distance ?? 'optimal';
  const canCapture = overrides.canCapture ?? (phase === 'capturing' && distance === 'optimal');

  return {
    phase,
    distance,
    lighting: overrides.lighting ?? 'good',
    blur: overrides.blur ?? 'sharp',
    canCapture,
    stagedUri: overrides.stagedUri ?? null,
    selectedFruit: overrides.selectedFruit ?? null,
    inference: overrides.inference ?? null,
    errorMessage: overrides.errorMessage ?? null,
    savedScanId: overrides.savedScanId ?? null,
  };
}

function resetToCapturing(state: ScanMachineState): ScanMachineState {
  return {
    phase: 'capturing',
    distance: state.distance,
    lighting: state.lighting,
    blur: state.blur,
    canCapture: state.distance === 'optimal',
    stagedUri: null,
    selectedFruit: null,
    inference: null,
    errorMessage: null,
    savedScanId: null,
  };
}

function routeDetectionComplete(
  state: ScanMachineState,
  action: Extract<ScanMachineAction, { type: 'DETECTION_COMPLETE' }>,
): ScanMachineState {
  const threshold = action.confidenceThreshold ?? FRUIT_CONFIDENCE_THRESHOLD;
  const conf = action.fruitConfidence;

  if (!action.fruit || !isSupportedCrop(action.fruit) || conf === null || conf < threshold) {
    return {
      ...state,
      phase: 'unsupported-fruit',
      canCapture: false,
      selectedFruit: null,
      errorMessage: null,
      inference: {
        fruitKey: null,
        fruitConf: conf,
        diseaseKey: null,
        diseaseConf: null,
        bbox: action.bbox ?? null,
        fruitBbox: action.fruitBbox ?? null,
        gradCamUri: null,
      },
    };
  }

  const fruit = action.fruit;
  const diseaseClass = action.diseaseClass ?? null;
  if (!diseaseClass || !isValidClassForCrop(fruit, diseaseClass)) {
    return {
      ...state,
      phase: 'error',
      canCapture: false,
      selectedFruit: fruit,
      errorMessage: 'Detection returned an invalid disease class for the detected fruit.',
      inference: null,
    };
  }

  const template = getTemplateForClass(fruit, diseaseClass);
  const nextPhase: ScanPhase =
    template === 'disease'
      ? 'result-disease'
      : template === 'awareness'
        ? 'result-awareness'
        : template === 'healthy'
          ? 'result-healthy'
          : 'error';

  const diseaseConf = action.diseaseConfidence ?? null;
  const diseaseThreshold = action.diseaseConfidenceThreshold ?? DISEASE_CONFIDENCE_THRESHOLD;
  const diseaseUncertain = diseaseConf !== null && diseaseConf < diseaseThreshold;

  return {
    ...state,
    phase: nextPhase,
    canCapture: false,
    selectedFruit: fruit,
    errorMessage: nextPhase === 'error' ? 'Unsupported result template.' : null,
    inference: {
      fruitKey: fruit,
      fruitConf: conf,
      diseaseKey: diseaseClass,
      diseaseConf,
      ...(diseaseUncertain ? { diseaseUncertain: true } : {}),
      bbox: action.bbox ?? null,
      ...(action.boxes ? { boxes: action.boxes } : {}),
      fruitBbox: action.fruitBbox ?? null,
      gradCamUri: action.gradCamUri ?? null,
    },
  };
}

/** Pure reducer governing the scan lifecycle, confidence gate, and explicit save/discard flow. */
export function transitionScanState(
  state: ScanMachineState,
  action: ScanMachineAction,
): ScanMachineState {
  switch (action.type) {
    case 'SET_DISTANCE':
      return {
        ...state,
        distance: action.distance,
        canCapture: state.phase === 'capturing' && action.distance === 'optimal',
      };
    case 'SET_LIGHTING':
      return {
        ...state,
        lighting: action.lighting,
      };
    case 'SET_BLUR':
      return {
        ...state,
        blur: action.blur,
      };
    case 'PHOTO_CAPTURED': {
      if (!action.uri) {
        return {
          ...state,
          phase: 'error',
          canCapture: false,
          errorMessage: 'No captured photo URI was provided.',
        };
      }
      return {
        ...state,
        phase: 'reviewing',
        canCapture: false,
        stagedUri: action.uri,
        selectedFruit: null,
        inference: null,
        errorMessage: null,
        savedScanId: null,
      };
    }
    case 'RUN_DETECTION': {
      if (!state.stagedUri) {
        return {
          ...state,
          phase: 'error',
          canCapture: false,
          errorMessage: 'Cannot run detection without a staged photo.',
        };
      }
      if (!action.canRunInference) {
        return {
          ...state,
          phase: 'no-model',
          canCapture: false,
          errorMessage: null,
        };
      }
      return {
        ...state,
        phase: 'detecting',
        canCapture: false,
        errorMessage: null,
      };
    }
    case 'DETECTION_COMPLETE':
      return routeDetectionComplete(state, action);
    case 'DETECTION_FAILED':
      return {
        ...state,
        phase: 'error',
        canCapture: false,
        errorMessage: action.error ?? 'Detection failed.',
      };
    case 'SELECT_MANUAL_FRUIT': {
      if (!isSupportedCrop(action.fruit)) {
        return {
          ...state,
          phase: 'error',
          canCapture: false,
          errorMessage: 'Unsupported fruit selection.',
        };
      }
      const overridesResult =
        state.phase === 'result-disease'
        || state.phase === 'result-awareness'
        || state.phase === 'result-healthy';
      const nextPhase: ScanPhase =
        state.phase === 'unsupported-fruit' || state.phase === 'reviewing' || overridesResult
          ? 'no-model'
          : state.phase;
      return {
        ...state,
        phase: nextPhase,
        selectedFruit: action.fruit,
        inference: overridesResult && state.inference
          ? {
              ...state.inference,
              fruitKey: action.fruit,
              diseaseKey: null,
              diseaseConf: null,
              diseaseUncertain: false,
            }
          : state.inference,
        errorMessage: null,
      };
    }
    case 'SAVE_SCAN':
      if (!state.stagedUri) {
        return {
          ...state,
          phase: 'error',
          canCapture: false,
          errorMessage: 'No staged photo to save.',
        };
      }
      return {
        ...state,
        savedScanId: action.scanId,
        errorMessage: null,
      };
    case 'DISCARD_SCAN':
    case 'RETAKE':
    case 'BACK':
    case 'RESET':
      return resetToCapturing(state);
  }
}

export interface AvailablePhaseActions {
  next: readonly ScanMachineAction['type'][];
  back: ScanMachineAction['type'];
}

const PHASE_ACTIONS: Record<ScanPhase, AvailablePhaseActions> = {
  capturing: { next: ['PHOTO_CAPTURED'], back: 'BACK' },
  reviewing: { next: ['RUN_DETECTION', 'SAVE_SCAN'], back: 'DISCARD_SCAN' },
  detecting: { next: ['DETECTION_COMPLETE', 'DETECTION_FAILED'], back: 'DISCARD_SCAN' },
  'unsupported-fruit': { next: ['SELECT_MANUAL_FRUIT', 'RETAKE'], back: 'RETAKE' },
  'result-disease': { next: ['SAVE_SCAN', 'SELECT_MANUAL_FRUIT'], back: 'DISCARD_SCAN' },
  'result-awareness': { next: ['SAVE_SCAN', 'SELECT_MANUAL_FRUIT'], back: 'DISCARD_SCAN' },
  'result-healthy': { next: ['SAVE_SCAN', 'SELECT_MANUAL_FRUIT'], back: 'DISCARD_SCAN' },
  'no-model': { next: ['SAVE_SCAN', 'SELECT_MANUAL_FRUIT'], back: 'DISCARD_SCAN' },
  error: { next: ['RETAKE', 'RUN_DETECTION'], back: 'BACK' },
};

/** Returns the valid forward and backward actions for any ScanPhase (P0-2). */
export function getAvailableActions(phase: ScanPhase): AvailablePhaseActions {
  return PHASE_ACTIONS[phase];
}
