export interface ShowcaseScrollMotion {
  entryEased: number;
  tableTransform: string;
  leftRailTransform: string;
  rightRailTransform: string;
  ticksScale: number;
  ticksOpacity: number;
  caliperPercent: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x) * (1 - x);
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

function computeCaliperPercent(
  rectTop: number,
  rectHeight: number,
  vh: number,
): number {
  const center = rectTop + rectHeight * 0.5;
  const sweepLinear = clamp01((0.88 * vh - center) / (0.7 * vh));

  if (sweepLinear <= 0.48) {
    return Math.round(24 + easeInOutSine(sweepLinear / 0.48) * 52);
  }
  if (sweepLinear <= 0.86) {
    return Math.round(76 - easeOutCubic((sweepLinear - 0.48) / 0.38) * 26);
  }
  return 50;
}

export function computeShowcaseScrollMotion(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): ShowcaseScrollMotion {
  const vh = viewportHeight > 0 ? viewportHeight : 900;
  const entryLinear = clamp01((0.94 * vh - rectTop) / (0.66 * vh));
  const entryEased = easeOutCubic(entryLinear);

  if (entryEased >= 0.999) {
    return {
      entryEased: 1,
      tableTransform: "none",
      leftRailTransform: "none",
      rightRailTransform: "none",
      ticksScale: 1,
      ticksOpacity: 1,
      caliperPercent: computeCaliperPercent(rectTop, rectHeight, vh),
    };
  }

  const ty = ((1 - entryEased) * 26).toFixed(2);
  const rx = ((1 - entryEased) * 5.5).toFixed(2);
  const scale = (0.97 + entryEased * 0.03).toFixed(4);
  const railShift = ((1 - entryEased) * 14).toFixed(2);

  return {
    entryEased,
    tableTransform: `perspective(1200px) translate3d(0, ${ty}px, 0) rotateX(${rx}deg) scale(${scale})`,
    leftRailTransform: `translate3d(-${railShift}px, 0, 0)`,
    rightRailTransform: `translate3d(${railShift}px, 0, 0)`,
    ticksScale: Number((1.035 - entryEased * 0.035).toFixed(4)),
    ticksOpacity: Number((0.45 + entryEased * 0.55).toFixed(3)),
    caliperPercent: computeCaliperPercent(rectTop, rectHeight, vh),
  };
}
