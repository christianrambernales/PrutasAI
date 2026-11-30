import { useCallback, useRef, useState } from 'react';
import type { DiseaseClassKey, SupportedCrop } from '../../core/config/cropMatrix';
import type { SqlDriver } from '../../core/db/driver';
import { insertScan, newScanUuid } from '../../core/db/repositories/scans';
import {
  createMonitoringSession,
  setMonitoringSessionLabel,
} from '../../core/db/repositories/monitoring';
import type { PhotoStore } from '../../core/files/photoStore';
import { roundCoordinate } from '../../core/geo/geocoding';
import manifest from '../../core/ml/manifest.json';
import { getModelMinConfidence, type Manifest } from '../../core/ml/manifest';
import type { OnDeviceInferenceRunner } from '../../core/ml/runner';
import type { CaptureTarget, Route } from '../../navigation/navState';
import type { AppState } from '../../state/appState';
import {
  type BlurStatus,
  type DistanceStatus,
  getInferenceLesionPercent,
  initialScanMachineState,
  type LightingStatus,
  type ScanMachineAction,
  type ScanMachineState,
  transitionScanState,
} from './scanStateMachine';

export interface CaptureRouteInput {
  db: SqlDriver;
  photoStore: PhotoStore;
  savedLocation: AppState['savedLocation'];
  /** Invalidates every dataVersion-keyed read after a write. */
  bumpData: () => void;
  replace: (route: Route) => void;
  back?: () => void;
  notify: (msg: string) => void;
  /** The verified local account scope at the instant the scan is saved. */
  accountId?: string | null;
  target?: CaptureTarget;
  /** Whether on-device inference weights can execute. Defaults to false. */
  canRunInference?: boolean;
  /** Optional platform inference runner when `canRunInference` is true. */
  inferenceRunner?: OnDeviceInferenceRunner;
  /** Invoked when a capture was initiated from Chat for 1-photo assistant staging. */
  onChatPhotoCaptured?: (ownedUri: string) => void;
}

export interface SaveScanOptions {
  fruitKey?: SupportedCrop | null;
  fruitConf?: number | null;
  diseaseKey?: DiseaseClassKey | null;
  diseaseConf?: number | null;
  bboxJson?: string | null;
}

export interface CaptureRoute {
  scanState: ScanMachineState;
  stagedUri: string | null;
  onCaptured: (uri: string) => Promise<void>;
  stageCapture: (uri: string) => Promise<string | void>;
  saveScan: (options?: SaveScanOptions) => Promise<string>;
  discardScan: () => Promise<void>;
  retake: () => Promise<void>;
  selectManualFruit: (fruit: SupportedCrop) => void;
  setDistance: (distance: DistanceStatus) => void;
  setLighting: (lighting: LightingStatus) => void;
  setBlur: (blur: BlurStatus) => void;
  dispatchScan: (action: ScanMachineAction) => void;
}

/**
 * Manages the scan capture lifecycle: checkpoint photos hand off directly to
 * monitoring, while normal scans stage the photo first and only write to SQLite
 * when the user explicitly confirms Save (or clean up on Discard / Retake).
 */
export function useCaptureRoute(input: CaptureRouteInput): CaptureRoute {
  const {
    db,
    photoStore,
    savedLocation,
    bumpData,
    replace,
    back,
    accountId = null,
    target,
    canRunInference = false,
    inferenceRunner,
    onChatPhotoCaptured,
  } = input;

  const [scanState, setScanState] = useState<ScanMachineState>(() => initialScanMachineState());
  const scanStateRef = useRef<ScanMachineState>(scanState);

  const applyAction = useCallback((action: ScanMachineAction): ScanMachineState => {
    const next = transitionScanState(scanStateRef.current, action);
    scanStateRef.current = next;
    setScanState(next);
    return next;
  }, []);

  const runDiseaseForCrop = useCallback(async (
    uri: string,
    fruit: SupportedCrop,
    fruitConfidence: number,
  ): Promise<void> => {
    if (!inferenceRunner?.available) return;
    const diseaseEntry = (manifest as Manifest).models.find(m => m.id === 'disease_detector');
    if (diseaseEntry?.fruits && !diseaseEntry.fruits.includes(fruit)) {
      applyAction({ type: 'SELECT_MANUAL_FRUIT', fruit });
      return;
    }
    try {
      const diseaseRes = await inferenceRunner.predictDisease(uri, fruit);
      const fruitThreshold = getModelMinConfidence(manifest as Manifest, 'fruit_detector');
      const diseaseThreshold = getModelMinConfidence(manifest as Manifest, 'disease_detector');
      if (scanStateRef.current.stagedUri !== uri) return;
      applyAction({
        type: 'DETECTION_COMPLETE',
        fruit,
        fruitConfidence,
        confidenceThreshold: fruitThreshold,
        diseaseClass: diseaseRes.diseaseClass,
        diseaseConfidence: diseaseRes.confidence,
        diseaseConfidenceThreshold: diseaseThreshold,
        bbox: diseaseRes.bbox,
        boxes: diseaseRes.boxes,
        gradCamUri: diseaseRes.gradCamUri,
      });
    } catch (error) {
      if (scanStateRef.current.stagedUri !== uri) return;
      applyAction({
        type: 'DETECTION_FAILED',
        error: error instanceof Error ? error.message : 'On-device detection failed.',
      });
    }
  }, [applyAction, inferenceRunner]);

  const runFullInference = useCallback(async (uri: string): Promise<void> => {
    if (!inferenceRunner?.available) return;
    try {
      const fruitThreshold = getModelMinConfidence(manifest as Manifest, 'fruit_detector');
      const fruitRes = await inferenceRunner.predictFruit(uri);
      if (scanStateRef.current.stagedUri !== uri) return;

      if (!fruitRes.fruit || fruitRes.confidence < fruitThreshold) {
        applyAction({
          type: 'DETECTION_COMPLETE',
          fruit: fruitRes.fruit,
          fruitConfidence: fruitRes.confidence,
          confidenceThreshold: fruitThreshold,
        });
        return;
      }

      await runDiseaseForCrop(uri, fruitRes.fruit, fruitRes.confidence);
    } catch (error) {
      if (scanStateRef.current.stagedUri !== uri) return;
      applyAction({
        type: 'DETECTION_FAILED',
        error: error instanceof Error ? error.message : 'On-device detection failed.',
      });
    }
  }, [applyAction, inferenceRunner, runDiseaseForCrop]);

  const stageCapture = useCallback(async (uri: string): Promise<string | void> => {
    let ownedUri: string | null = null;
    try {
      ownedUri = await photoStore.copyToOwned(uri);

      if (target?.type === 'checkpoint') {
        replace({
          name: 'monitoring',
          sessionId: target.sessionId,
          dayNumber: target.dayNumber,
          stagedPhotoUri: ownedUri,
        });
        return;
      }

      if (target?.type === 'chatPhoto') {
        onChatPhotoCaptured?.(ownedUri);
        back?.();
        return ownedUri;
      }

      const previousStaged = scanStateRef.current.stagedUri;
      const previousSaved = scanStateRef.current.savedScanId;
      if (previousStaged && !previousSaved && previousStaged !== ownedUri) {
        try {
          await photoStore.deleteOwned(previousStaged);
        } catch {
          // Ignore cleanup errors for previous temporary staged copy
        }
      }

      applyAction({ type: 'PHOTO_CAPTURED', uri: ownedUri });
      applyAction({ type: 'RUN_DETECTION', canRunInference });
      if (target?.type === 'baseline' && target.crop) {
        applyAction({ type: 'SELECT_MANUAL_FRUIT', fruit: target.crop });
        if (canRunInference && inferenceRunner?.available) {
          void runDiseaseForCrop(ownedUri, target.crop, 1);
        }
      } else if (canRunInference && inferenceRunner?.available) {
        void runFullInference(ownedUri);
      }
      return ownedUri;
    } catch {
      if (ownedUri) {
        try {
          await photoStore.deleteOwned(ownedUri);
        } catch {
          // Ignore cleanup errors
        }
      }
      throw new Error('Failed to save the captured photo.');
    }
  }, [applyAction, back, canRunInference, inferenceRunner, onChatPhotoCaptured, photoStore, replace, runDiseaseForCrop, runFullInference, target]);

  const onCaptured = useCallback(async (uri: string): Promise<void> => {
    await stageCapture(uri);
  }, [stageCapture]);

  const saveScan = useCallback(async (options?: SaveScanOptions): Promise<string> => {
    const current = scanStateRef.current;
    const stagedUri = current.stagedUri;
    if (!stagedUri) {
      throw new Error('No staged photo to save.');
    }

    const scanId = newScanUuid();
    const baselineCrop = target?.type === 'baseline' ? (target.crop ?? null) : null;
    const baselineLabel = target?.type === 'baseline' ? (target.label?.trim() ?? '') : '';
    const isMonitoringBaseline =
      target?.type === 'baseline' && (baselineCrop !== null || baselineLabel.length > 0);

    const fruitKey = options?.fruitKey !== undefined
      ? options.fruitKey
      : (current.inference?.fruitKey ?? current.selectedFruit ?? baselineCrop);
    const fruitConf = options?.fruitConf !== undefined
      ? options.fruitConf
      : (current.inference?.fruitConf ?? null);
    const bboxJson = options?.bboxJson !== undefined
      ? options.bboxJson
      : (current.inference?.bbox ? JSON.stringify(current.inference.bbox) : null);

    try {
      insertScan(db, {
        uuid: scanId,
        imageUri: stagedUri,
        createdAt: new Date().toISOString(),
        fruitKey,
        fruitConf,
        varietyKey: null,
        varietyConf: null,
        bboxJson,
        manifestVersion: manifest.manifest_version,
        // Already rounded to 2 dp in app state; the server rounds again.
        lat: savedLocation ? roundCoordinate(savedLocation.latitude) : null,
        lon: savedLocation ? roundCoordinate(savedLocation.longitude) : null,
        isOwnedPhoto: true,
        accountId,
      });

      if (isMonitoringBaseline) {
        const session = await createMonitoringSession(db, scanId, { activeAccountId: accountId });
        if (baselineLabel.length > 0) {
          setMonitoringSessionLabel(db, session.id, baselineLabel);
        }
        bumpData();
        applyAction({ type: 'SAVE_SCAN', scanId });
        applyAction({ type: 'RESET' });
        replace({ name: 'monitoring', sessionId: session.id });
        return scanId;
      }

      bumpData();
      applyAction({ type: 'SAVE_SCAN', scanId });
      const inf = current.inference;
      applyAction({ type: 'RESET' });
      if (inf?.diseaseKey) {
        replace({
          name: 'result',
          scanId,
          analysis: {
            photoUri: stagedUri,
            cropKey: inf.fruitKey,
            cropConfidencePct: inf.fruitConf !== null ? Math.round(inf.fruitConf * 100) : null,
            diseaseKey: inf.diseaseKey,
            lesionPercent: getInferenceLesionPercent(inf),
            bbox: inf.bbox
              ? {
                  x: inf.bbox.x ?? 0.2,
                  y: inf.bbox.y ?? 0.2,
                  width: inf.bbox.width,
                  height: inf.bbox.height,
                }
              : null,
            boxes: inf.boxes,
            gradCamUri: inf.gradCamUri,
          },
        });
        return scanId;
      }
      replace({ name: 'captureResult', scanId, photoUri: stagedUri, view: 'summary' });
      return scanId;
    } catch {
      // Keep the staged photo and review state so the user can retry Save or explicitly Discard.
      throw new Error('Failed to save the captured photo.');
    }
  }, [accountId, applyAction, bumpData, db, photoStore, replace, savedLocation, target]);

  const discardScan = useCallback(async (): Promise<void> => {
    const stagedUri = scanStateRef.current.stagedUri;
    if (stagedUri) {
      try {
        await photoStore.deleteOwned(stagedUri);
      } catch {
        // Ignore cleanup errors if already removed
      }
    }
    applyAction({ type: 'DISCARD_SCAN' });
  }, [applyAction, photoStore]);

  const retake = useCallback(async (): Promise<void> => {
    const current = scanStateRef.current;
    if (current.stagedUri && !current.savedScanId) {
      try {
        await photoStore.deleteOwned(current.stagedUri);
      } catch {
        // Ignore cleanup errors
      }
    }
    applyAction({ type: 'RETAKE' });
  }, [applyAction, photoStore]);

  const selectManualFruit = useCallback((fruit: SupportedCrop) => {
    const staged = scanStateRef.current.stagedUri;
    applyAction({ type: 'SELECT_MANUAL_FRUIT', fruit });
    if (canRunInference && inferenceRunner?.available && staged) {
      const diseaseEntry = (manifest as Manifest).models.find(m => m.id === 'disease_detector');
      if (!diseaseEntry?.fruits || diseaseEntry.fruits.includes(fruit)) {
        applyAction({ type: 'RUN_DETECTION', canRunInference: true });
        void runDiseaseForCrop(staged, fruit, 1);
      }
    }
  }, [applyAction, canRunInference, inferenceRunner, runDiseaseForCrop]);

  const setDistance = useCallback((distance: DistanceStatus) => {
    applyAction({ type: 'SET_DISTANCE', distance });
  }, [applyAction]);

  const setLighting = useCallback((lighting: LightingStatus) => {
    applyAction({ type: 'SET_LIGHTING', lighting });
  }, [applyAction]);

  const setBlur = useCallback((blur: BlurStatus) => {
    applyAction({ type: 'SET_BLUR', blur });
  }, [applyAction]);

  return {
    scanState,
    stagedUri: scanState.stagedUri,
    onCaptured,
    stageCapture,
    saveScan,
    discardScan,
    retake,
    selectManualFruit,
    setDistance,
    setLighting,
    setBlur,
    dispatchScan: applyAction,
  };
}
