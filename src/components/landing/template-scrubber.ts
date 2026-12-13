export const MIN_SCRUB_PERCENT = 8;
export const MAX_SCRUB_PERCENT = 92;

export function clampScrubPercent(value: number): number {
  if (Number.isNaN(value)) return 50;
  return Math.min(MAX_SCRUB_PERCENT, Math.max(MIN_SCRUB_PERCENT, Math.round(value)));
}

export function computePointerPercent(clientX: number, rectLeft: number, rectWidth: number): number {
  if (rectWidth <= 0) return 50;
  const raw = ((clientX - rectLeft) / rectWidth) * 100;
  return clampScrubPercent(raw);
}
