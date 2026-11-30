import {
  getAvailableActions,
  initialScanMachineState,
  transitionScanState,
  type ScanPhase,
} from '../scanStateMachine';
import { FRUIT_CONFIDENCE_THRESHOLD, SUPPORTED_CROPS } from '../../../core/config/cropMatrix';

describe('Scan state machine (P0-1, P0-2, P0-5)', () => {
  it('blocks capture when distance check reports too-close or too-far', () => {
    const state = initialScanMachineState();
    const tooClose = transitionScanState(state, { type: 'SET_DISTANCE', distance: 'too-close' });
    expect(tooClose.canCapture).toBe(false);
    const tooFar = transitionScanState(tooClose, { type: 'SET_DISTANCE', distance: 'too-far' });
    expect(tooFar.canCapture).toBe(false);
    const optimal = transitionScanState(tooFar, { type: 'SET_DISTANCE', distance: 'optimal' });
    expect(optimal.canCapture).toBe(true);
  });

  it('updates lighting and blur feedback statuses cleanly', () => {
    const state = initialScanMachineState();
    const lowLight = transitionScanState(state, { type: 'SET_LIGHTING', lighting: 'low-light' });
    expect(lowLight.lighting).toBe('low-light');
    const blurry = transitionScanState(lowLight, { type: 'SET_BLUR', blur: 'blurry' });
    expect(blurry.blur).toBe('blurry');
    const sharp = transitionScanState(blurry, { type: 'SET_BLUR', blur: 'sharp' });
    expect(sharp.blur).toBe('sharp');
  });

  it('transitions from reviewing to no-model when model weights are not installed', () => {
    const reviewing = { ...initialScanMachineState(), phase: 'reviewing' as const, stagedUri: 'file:///test.jpg' };
    const next = transitionScanState(reviewing, { type: 'RUN_DETECTION', canRunInference: false });
    expect(next.phase).toBe('no-model');
    expect(next.stagedUri).toBe('file:///test.jpg');
  });

  it('transitions from reviewing to detecting when model weights are available', () => {
    const reviewing = { ...initialScanMachineState(), phase: 'reviewing' as const, stagedUri: 'file:///test.jpg' };
    const next = transitionScanState(reviewing, { type: 'RUN_DETECTION', canRunInference: true });
    expect(next.phase).toBe('detecting');
  });

  it('transitions to unsupported-fruit when fruit confidence is below 90% or fruit is unsupported', () => {
    const detecting = { ...initialScanMachineState(), phase: 'detecting' as const, stagedUri: 'file:///test.jpg' };
    const belowThreshold = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'mango',
      fruitConfidence: 0.89,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'anthracnose',
    });
    expect(belowThreshold.phase).toBe('unsupported-fruit');
    expect(belowThreshold.selectedFruit).toBeNull();
    expect(belowThreshold.inference?.fruitConf).toBe(0.89);

    const unsupportedCrop = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'pineapple',
      fruitConfidence: 0.99,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'anthracnose',
    });
    expect(unsupportedCrop.phase).toBe('unsupported-fruit');

    const nullFruit = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: null,
      fruitConfidence: null,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
    });
    expect(nullFruit.phase).toBe('unsupported-fruit');
  });

  it('routes supported detections (>= 90%) to result-disease, result-awareness, or result-healthy per matrix', () => {
    const detecting = { ...initialScanMachineState(), phase: 'detecting' as const, stagedUri: 'file:///test.jpg' };

    const awareness = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'mango',
      fruitConfidence: 0.92,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'stem_end_rot',
    });
    expect(awareness.phase).toBe('result-awareness');
    expect(awareness.inference?.fruitKey).toBe('mango');
    expect(awareness.inference?.diseaseKey).toBe('stem_end_rot');

    const disease = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'papaya',
      fruitConfidence: 0.9,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'ring_spot',
      diseaseConfidence: 0.91,
    });
    expect(disease.phase).toBe('result-disease');
    expect(disease.inference?.diseaseConf).toBe(0.91);
    expect(disease.inference?.diseaseUncertain).toBeUndefined();

    const uncertainDisease = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'papaya',
      fruitConfidence: 0.95,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'ring_spot',
      diseaseConfidence: 0.79,
    });
    expect(uncertainDisease.phase).toBe('result-disease');
    expect(uncertainDisease.inference?.diseaseUncertain).toBe(true);

    const healthy = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'banana',
      fruitConfidence: 0.93,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'healthy',
    });
    expect(healthy.phase).toBe('result-healthy');

    const overridden = transitionScanState(healthy, {
      type: 'SELECT_MANUAL_FRUIT',
      fruit: 'mango',
    });
    expect(overridden.phase).toBe('no-model');
    expect(overridden.selectedFruit).toBe('mango');
    expect(overridden.inference?.fruitKey).toBe('mango');
    expect(overridden.inference?.diseaseKey).toBeNull();
  });

  it('transitions to error when disease class is invalid for the detected crop or missing', () => {
    const detecting = { ...initialScanMachineState(), phase: 'detecting' as const, stagedUri: 'file:///test.jpg' };
    const invalidForCrop = transitionScanState(detecting, {
      type: 'DETECTION_COMPLETE',
      fruit: 'banana',
      fruitConfidence: 0.95,
      confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      diseaseClass: 'scab',
    });
    expect(invalidForCrop.phase).toBe('error');

    const failed = transitionScanState(detecting, {
      type: 'DETECTION_FAILED',
      error: 'Inference runner crashed',
    });
    expect(failed.phase).toBe('error');
    expect(failed.errorMessage).toBe('Inference runner crashed');
  });

  it('handles manual fruit choice from unsupported-fruit and save/discard explicit transitions', () => {
    const unsupported = {
      ...initialScanMachineState(),
      phase: 'unsupported-fruit' as const,
      stagedUri: 'file:///staged.jpg',
    };
    for (const crop of SUPPORTED_CROPS) {
      const selected = transitionScanState(unsupported, { type: 'SELECT_MANUAL_FRUIT', fruit: crop });
      expect(selected.selectedFruit).toBe(crop);
      expect(selected.phase).toBe('no-model');
    }

    const noModel = {
      ...initialScanMachineState(),
      phase: 'no-model' as const,
      stagedUri: 'file:///staged.jpg',
      selectedFruit: 'mango' as const,
    };
    const saved = transitionScanState(noModel, { type: 'SAVE_SCAN', scanId: 'scan-uuid-1' });
    expect(saved.savedScanId).toBe('scan-uuid-1');

    const discarded = transitionScanState(noModel, { type: 'DISCARD_SCAN' });
    expect(discarded.phase).toBe('capturing');
    expect(discarded.stagedUri).toBeNull();
    expect(discarded.selectedFruit).toBeNull();
    expect(discarded.savedScanId).toBeNull();
  });

  it('guarantees every ScanPhase has at least one next action and a way back (P0-2)', () => {
    const phases: ScanPhase[] = [
      'capturing',
      'reviewing',
      'detecting',
      'unsupported-fruit',
      'result-disease',
      'result-awareness',
      'result-healthy',
      'no-model',
      'error',
    ];

    for (const phase of phases) {
      const actions = getAvailableActions(phase);
      expect(actions.next.length).toBeGreaterThanOrEqual(1);
      expect(actions.back).toBeTruthy();

      const state = {
        ...initialScanMachineState(),
        phase,
        stagedUri: phase === 'capturing' ? null : 'file:///staged.jpg',
      };
      const backed = transitionScanState(state, { type: 'BACK' });
      expect(backed.phase).toBe('capturing');
    }
  });

  it('resets back to capturing and clears stagedUri, selectedFruit, and savedScanId on RESET', () => {
    const saved = {
      ...initialScanMachineState(),
      phase: 'no-model' as const,
      stagedUri: 'file:///owned/saved.jpg',
      selectedFruit: 'mango' as const,
      savedScanId: 'scan-123',
      errorMessage: 'old error',
    };
    const reset = transitionScanState(saved, { type: 'RESET' });
    expect(reset.phase).toBe('capturing');
    expect(reset.stagedUri).toBeNull();
    expect(reset.selectedFruit).toBeNull();
    expect(reset.savedScanId).toBeNull();
    expect(reset.errorMessage).toBeNull();
  });
});
