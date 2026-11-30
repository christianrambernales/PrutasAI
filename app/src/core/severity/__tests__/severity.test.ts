import { assessSeverity, computeBoxesUnionArea, computeLesionPercent } from '../index';

const box = (width: number, height: number) => ({ width, height });

test('reports mild below 15 percent of the fruit area', () => {
  // 10 x 10 lesion inside a 100 x 100 fruit = 1%
  expect(assessSeverity(box(10, 10), box(100, 100))).toEqual({
    severity: 'mild',
    percent: 1,
  });
});

test('reports moderate at exactly 15 percent', () => {
  expect(assessSeverity(box(15, 100), box(100, 100)).severity).toBe('moderate');
});

test('reports moderate at exactly 40 percent', () => {
  expect(assessSeverity(box(40, 100), box(100, 100)).severity).toBe('moderate');
});

test('reports severe above 40 percent', () => {
  expect(assessSeverity(box(41, 100), box(100, 100)).severity).toBe('severe');
});

test('reports undetermined when stage 1 produced no fruit box', () => {
  expect(assessSeverity(box(10, 10), null)).toEqual({
    severity: 'undetermined',
    percent: null,
  });
});

test('reports undetermined when there is no lesion box', () => {
  expect(assessSeverity(null, box(100, 100)).severity).toBe('undetermined');
});

test('reports undetermined rather than dividing by a zero-area fruit box', () => {
  expect(assessSeverity(box(10, 10), box(0, 100)).severity).toBe('undetermined');
});

test('is scale invariant: the same fruit shot twice as close scores the same', () => {
  const far = assessSeverity(box(20, 20), box(100, 100));
  const near = assessSeverity(box(40, 40), box(200, 200));
  expect(near).toEqual(far);
});

test('clamps a lesion larger than the fruit box to 100 percent', () => {
  expect(assessSeverity(box(200, 200), box(100, 100))).toEqual({
    severity: 'severe',
    percent: 100,
  });
});

test('computeBoxesUnionArea sums disjoint boxes accurately', () => {
  const area = computeBoxesUnionArea([
    { x: 0, y: 0, width: 0.2, height: 0.2 },
    { x: 0.5, y: 0.5, width: 0.3, height: 0.2 },
  ]);
  expect(area).toBeCloseTo(0.04 + 0.06, 6);
});

test('computeBoxesUnionArea does not double-count overlapping boxes', () => {
  const area = computeBoxesUnionArea([
    { x: 0, y: 0, width: 0.4, height: 0.4 },
    { x: 0.2, y: 0.2, width: 0.4, height: 0.4 },
  ]);
  // 0.16 + 0.16 - 0.04 = 0.28
  expect(area).toBeCloseTo(0.28, 6);
});

test('computeLesionPercent computes percentage against whole image or fruit box', () => {
  const boxes = [
    { x: 0.1, y: 0.1, width: 0.3, height: 0.3 },
    { x: 0.2, y: 0.2, width: 0.3, height: 0.3 },
  ];
  // Union = 0.09 + 0.09 - 0.04 = 0.14 => 14.0% of whole image
  expect(computeLesionPercent(boxes, null)).toBe(14);
  // Inside a 0.5 x 0.5 fruit box (area 0.25) => 0.14 / 0.25 = 56.0%
  expect(computeLesionPercent(boxes, { width: 0.5, height: 0.5 })).toBe(56);
  expect(computeLesionPercent([], null)).toBeNull();
});
