import {
  decodeFruitClassification,
  decodeYoloDetection,
  YOLO_DISEASE_LABELS,
} from '../yolo';

describe('YOLO decoders', () => {
  it('decodes normalized probabilities and logits for fruit classification', () => {
    const probs = decodeFruitClassification([0.94, 0.06]);
    expect(probs.fruit).toBe('mango');
    expect(probs.confidence).toBeCloseTo(0.94, 4);

    const logits = decodeFruitClassification([0.2, 3.0]);
    expect(logits.fruit).toBe('papaya');
    expect(logits.confidence).toBeGreaterThan(0.9);
  });

  it('decodes [1, 11, N] YOLO detection output filtered to valid crop classes', () => {
    const numBoxes = 4;
    const numChannels = 4 + YOLO_DISEASE_LABELS.length;
    const tensor = new Float32Array(numChannels * numBoxes);

    // Box 0: ring_spot (invalid for mango!) with high score 0.99
    tensor[0 * numBoxes + 0] = 0.5;
    tensor[1 * numBoxes + 0] = 0.5;
    tensor[2 * numBoxes + 0] = 0.2;
    tensor[3 * numBoxes + 0] = 0.2;
    tensor[(4 + 3) * numBoxes + 0] = 0.99;

    // Box 1: anthracnose (valid for mango) with score 0.86
    tensor[0 * numBoxes + 1] = 0.4;
    tensor[1 * numBoxes + 1] = 0.4;
    tensor[2 * numBoxes + 1] = 0.25;
    tensor[3 * numBoxes + 1] = 0.20;
    tensor[(4 + 0) * numBoxes + 1] = 0.86;

    const decoded = decodeYoloDetection(tensor, 'mango', { numBoxes });
    expect(decoded.diseaseClass).toBe('anthracnose');
    expect(decoded.confidence).toBeCloseTo(0.86, 4);
    expect(decoded.bbox?.width).toBeCloseTo(0.25, 4);
    expect(decoded.bbox?.height).toBeCloseTo(0.2, 4);
    expect(decoded.uncertain).toBe(false);
  });

  it('flags disease detection below 0.80 as uncertain and falls back honestly when empty', () => {
    const numBoxes = 2;
    const numChannels = 4 + YOLO_DISEASE_LABELS.length;
    const tensor = new Float32Array(numChannels * numBoxes);

    // Box 0: scab on mango with score 0.65 (< 0.80)
    tensor[0 * numBoxes + 0] = 320;
    tensor[1 * numBoxes + 0] = 320;
    tensor[2 * numBoxes + 0] = 64;
    tensor[3 * numBoxes + 0] = 128;
    tensor[(4 + 4) * numBoxes + 0] = 0.65;

    const lowConf = decodeYoloDetection(tensor, 'mango', { numBoxes, inputSize: 640 });
    expect(lowConf.diseaseClass).toBe('scab');
    expect(lowConf.uncertain).toBe(true);
    expect(lowConf.bbox?.width).toBeCloseTo(0.1, 4);
    expect(lowConf.bbox?.height).toBeCloseTo(0.2, 4);

    const empty = decodeYoloDetection(new Float32Array(numChannels * numBoxes), 'papaya', { numBoxes });
    expect(empty.diseaseClass).toBe('healthy');
    expect(empty.confidence).toBeNull();
    expect(empty.uncertain).toBe(true);
  });
});
