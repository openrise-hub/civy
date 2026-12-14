export interface TransitionBubble {
  id: number;
  laneY: number;
  delay: number;
  speed: number;
  peakScale: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phase: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface ModeSweepInput {
  width: number;
  height: number;
  progress: number;
  direction: 1 | -1;
  timeSec: number;
}

function seededUnit(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function createTransitionBubbles(count = 22): TransitionBubble[] {
  const bodies: TransitionBubble[] = [];

  for (let i = 0; i < count; i += 1) {
    const lane = (i + 0.5) / count;
    const jitterY = (seededUnit(i + 5) - 0.5) * 0.08;

    bodies.push({
      id: i,
      laneY: Math.max(0.04, Math.min(0.96, lane + jitterY)),
      delay: seededUnit(i + 11) * 0.26,
      speed: 1.02 + seededUnit(i + 17) * 0.34,
      peakScale: 0.22 + seededUnit(i + 29) * 0.14,
      wobbleAmp: 10 + seededUnit(i + 37) * 22,
      wobbleFreq: 3.5 + seededUnit(i + 41) * 3.0,
      phase: seededUnit(i + 47) * Math.PI * 2,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 0,
    });
  }

  return bodies;
}

function computeCenterBoost(progress: number): number {
  if (progress <= 0.34 || progress >= 0.64) return 1;
  return 1 + Math.sin(((progress - 0.34) / 0.3) * Math.PI) * 0.38;
}

export function stepTransitionBubbles(
  bodies: TransitionBubble[],
  input: ModeSweepInput,
): void {
  const safeP = clampUnit(input.progress);
  const maxDim = Math.max(input.width, input.height, 400);
  const centerBoost = computeCenterBoost(safeP);

  for (const body of bodies) {
    const span = Math.max(0.45, 1 - body.delay);
    const localP = clampUnit(((safeP - body.delay) / span) * body.speed);
    const startX = input.direction === 1 ? -0.22 * input.width : 1.22 * input.width;
    const endX = input.direction === 1 ? 1.22 * input.width : -0.22 * input.width;
    const easedX =
      localP < 0.5
        ? 2 * localP * localP
        : 1 - Math.pow(-2 * localP + 2, 2) / 2;

    const tx = startX + (endX - startX) * easedX;
    const ty =
      body.laneY * input.height +
      Math.sin(localP * Math.PI * body.wobbleFreq + body.phase + input.timeSec * 4) *
        body.wobbleAmp;

    body.vx = (body.vx + (tx - body.x) * 0.42) * 0.65;
    body.vy = (body.vy + (ty - body.y) * 0.42) * 0.65;
    body.x += body.vx;
    body.y += body.vy;

    const envelope = Math.sin(localP * Math.PI);
    body.radius = Math.max(0, maxDim * body.peakScale * envelope * centerBoost);
  }
}
