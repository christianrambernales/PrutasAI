/**
 * Severity is the lesion area divided by the fruit bounding-box area from
 * stage 1 — never by the whole image, so the result does not change with
 * camera distance. Thresholds match Thesis 1 so figures stay comparable.
 */

export type Severity = 'mild' | 'moderate' | 'severe';
export type SeverityLabel = Severity | 'undetermined';

export interface Box {
  width: number;
  height: number;
}

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type SeverityResult =
  | { severity: Severity; percent: number }
  | { severity: 'undetermined'; percent: null };

const UNDETERMINED = { severity: 'undetermined', percent: null } as const;

const area = (b: Box) => b.width * b.height;

function classify(percent: number): Severity {
  if (percent < 15) return 'mild';
  if (percent <= 40) return 'moderate';
  return 'severe';
}

export function assessSeverity(lesion: Box | null, fruit: Box | null): SeverityResult {
  if (lesion === null || fruit === null) return UNDETERMINED;

  const fruitArea = area(fruit);
  if (fruitArea <= 0) return UNDETERMINED;

  const raw = (area(lesion) / fruitArea) * 100;
  const percent = Math.round(Math.min(raw, 100) * 10) / 10;
  return { severity: classify(percent), percent };
}

/**
 * Exact 2D union area of axis-aligned normalized rectangles clamped to [0, 1].
 * Uses an x-coordinate sweep with merged y-intervals so overlapping detections
 * are never double-counted.
 */
export function computeBoxesUnionArea(boxes: readonly BoxRect[]): number {
  const rects = boxes
    .map((b) => {
      const x1 = Math.max(0, Math.min(1, b.x));
      const y1 = Math.max(0, Math.min(1, b.y));
      const x2 = Math.max(x1, Math.min(1, b.x + b.width));
      const y2 = Math.max(y1, Math.min(1, b.y + b.height));
      return { x1, y1, x2, y2 };
    })
    .filter((r) => r.x2 > r.x1 && r.y2 > r.y1);

  if (rects.length === 0) return 0;

  const xs = Array.from(new Set(rects.flatMap((r) => [r.x1, r.x2]))).sort((a, b) => a - b);
  let totalArea = 0;

  for (let i = 0; i < xs.length - 1; i++) {
    const xStart = xs[i];
    const xEnd = xs[i + 1];
    const dx = xEnd - xStart;
    if (dx <= 0) continue;

    const activeY: Array<[number, number]> = [];
    for (const r of rects) {
      if (r.x1 <= xStart && r.x2 >= xEnd) {
        activeY.push([r.y1, r.y2]);
      }
    }
    if (activeY.length === 0) continue;

    activeY.sort((a, b) => a[0] - b[0]);
    let coveredY = 0;
    let curStart = activeY[0][0];
    let curEnd = activeY[0][1];
    for (let j = 1; j < activeY.length; j++) {
      const [y1, y2] = activeY[j];
      if (y1 <= curEnd) {
        curEnd = Math.max(curEnd, y2);
      } else {
        coveredY += curEnd - curStart;
        curStart = y1;
        curEnd = y2;
      }
    }
    coveredY += curEnd - curStart;
    totalArea += dx * coveredY;
  }

  return totalArea;
}

/**
 * Computes lesion coverage percentage (0..100, 1 decimal place) from the union
 * of all detected lesion boxes divided by the fruit box (or whole image if null).
 */
export function computeLesionPercent(
  lesionBoxes: readonly BoxRect[] | null | undefined,
  fruit: Box | null = null,
): number | null {
  if (!lesionBoxes || lesionBoxes.length === 0) return null;
  const unionArea = computeBoxesUnionArea(lesionBoxes);
  if (unionArea <= 0) return null;
  const denominator = fruit && fruit.width * fruit.height > 0 ? fruit.width * fruit.height : 1;
  const raw = (unionArea / denominator) * 100;
  return Math.round(Math.min(raw, 100) * 10) / 10;
}
