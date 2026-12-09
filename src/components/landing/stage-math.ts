export interface LayerTransform {
  visible: boolean;
  transform: string;
  opacity: number;
  filter: string;
}

export interface SceneFrame {
  visible: boolean;
  clipPath: string;
  scene: LayerTransform;
  mid: LayerTransform;
  near: LayerTransform;
}

export interface WipeFrame {
  pierVisible: boolean;
  pierTransform: string;
  slabVisible: boolean;
  slabTransform: string;
  doorsVisible: boolean;
  doorLeftTransform: string;
  doorRightTransform: string;
}

export interface BeatFrame {
  visible: boolean;
  opacity: number;
  transform: string;
  interactive: boolean;
}

export interface StageFrame {
  p: number;
  showChrome: boolean;
  coverTitle: LayerTransform;
  scenes: [SceneFrame, SceneFrame, SceneFrame, SceneFrame, SceneFrame];
  wipes: WipeFrame;
  beats: [BeatFrame, BeatFrame, BeatFrame, BeatFrame, BeatFrame];
  footer: BeatFrame;
}

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function rangeProgress(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp01((p - start) / (end - start));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = rangeProgress(x, edge0, edge1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function translate3d(txPct: number, tyPct: number, scale = 1): string {
  return `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
}

function hiddenLayer(): LayerTransform {
  return { visible: false, transform: "translate3d(0, 0, 0)", opacity: 0, filter: "none" };
}

function hiddenScene(): SceneFrame {
  const off = hiddenLayer();
  return { visible: false, clipPath: "none", scene: off, mid: off, near: off };
}

interface BeatWindow {
  fadeInStart: number;
  fadeInEnd: number;
  fadeOutStart: number;
  fadeOutEnd: number;
  centered?: boolean;
}

function computeBeat(p: number, win: BeatWindow, reducedMotion: boolean): BeatFrame {
  const enter = win.fadeInEnd <= win.fadeInStart ? 1 : smoothstep(win.fadeInStart, win.fadeInEnd, p);
  const exit = win.fadeOutEnd <= win.fadeOutStart ? 1 : 1 - smoothstep(win.fadeOutStart, win.fadeOutEnd, p);
  const opacity = clamp01(enter * exit);
  const visible = opacity > 0.005;
  const dy = reducedMotion ? 0 : (1 - enter) * 18 - (1 - exit) * 14;
  const baseX = win.centered ? "-50%" : "0px";
  return {
    visible,
    opacity,
    transform: `translate3d(${baseX}, ${dy.toFixed(2)}px, 0)`,
    interactive: opacity > 0.45,
  };
}

function computeScene1(
  p: number,
  px: number,
  py: number,
  reducedMotion: boolean,
): { scene: SceneFrame; coverTitle: LayerTransform } {
  if (p >= 0.245) {
    return { scene: hiddenScene(), coverTitle: hiddenLayer() };
  }
  const t = rangeProgress(p, 0, 0.22);
  const m = reducedMotion ? 0 : 1;
  const titleFade = 1 - smoothstep(0.055, 0.145, p);
  const titleTy = lerp(0, -14, rangeProgress(p, 0, 0.16)) * m;
  const nearBlur = t > 0.08 && !reducedMotion ? `blur(${(t * 2.8).toFixed(2)}px)` : "none";

  const sceneFrame: SceneFrame = {
    visible: true,
    clipPath: "none",
    scene: {
      visible: true,
      transform: translate3d(lerp(0, -2.4, t) * m + px * -0.5, lerp(0, -1.2, t) * m + py * -0.35, 1.04 + t * 0.05 * m),
      opacity: 1,
      filter: "none",
    },
    mid: {
      visible: true,
      transform: translate3d(lerp(0, 4.5, t) * m + px * 1.15, lerp(0, 6.5, t) * m + py * 0.75, 1 + t * 0.08 * m),
      opacity: 1,
      filter: "none",
    },
    near: {
      visible: true,
      transform: translate3d(lerp(-5.5, -24, t) * m + px * 2.1, lerp(0, -3, t) * m + py * 1.2, 1.02 + t * 0.14 * m),
      opacity: 1,
      filter: nearBlur,
    },
  };

  const coverTitle: LayerTransform = {
    visible: titleFade > 0.005,
    transform: `translate3d(${(px * 0.45).toFixed(3)}%, ${(titleTy + py * 0.3).toFixed(3)}%, 0)`,
    opacity: titleFade,
    filter: "none",
  };

  return { scene: sceneFrame, coverTitle };
}

function computeScene2(p: number, px: number, py: number, reducedMotion: boolean): SceneFrame {
  if (p < 0.18 || p >= 0.445) return hiddenScene();
  const wipeIn = rangeProgress(p, 0.18, 0.25);
  const spinePct = clamp01((50 + lerp(76, -76, wipeIn)) / 100) * 100;
  const clipPath = wipeIn < 1 ? `inset(0 0 0 ${spinePct.toFixed(2)}%)` : "none";
  const t = rangeProgress(p, 0.21, 0.42);
  const m = reducedMotion ? 0 : 1;

  return {
    visible: true,
    clipPath,
    scene: {
      visible: true,
      transform: translate3d(lerp(2.2, -2.2, t) * m + px * -0.45, lerp(1, -1.5, t) * m + py * -0.35, 1.05 + t * 0.04 * m),
      opacity: 1,
      filter: "none",
    },
    mid: {
      visible: true,
      transform: translate3d(lerp(4, -3, t) * m + px * 1.05, lerp(6, -1, t) * m + py * 0.65, 1.02),
      opacity: 1,
      filter: "none",
    },
    near: {
      visible: true,
      transform: translate3d(lerp(-14, -22, t) * m + px * 1.9, lerp(24, 15, t) * m + py * 1.1, 1.02),
      opacity: 1,
      filter: "none",
    },
  };
}

function computeScene3(p: number, px: number, py: number, reducedMotion: boolean): SceneFrame {
  if (p < 0.38 || p >= 0.615) return hiddenScene();
  const wipeIn = rangeProgress(p, 0.38, 0.45);
  const bandPct = clamp01((50 + lerp(74, -74, wipeIn)) / 100) * 100;
  const clipPath = wipeIn < 1 ? `inset(${bandPct.toFixed(2)}% 0 0 0)` : "none";
  const t = rangeProgress(p, 0.42, 0.61);
  const m = reducedMotion ? 0 : 1;

  return {
    visible: true,
    clipPath,
    scene: {
      visible: true,
      transform: translate3d(lerp(-2, 1.8, t) * m + px * -0.45, lerp(1.5, -1.5, t) * m + py * -0.35, 1.05 + t * 0.04 * m),
      opacity: 1,
      filter: "none",
    },
    mid: {
      visible: true,
      transform: translate3d(lerp(-5, 2, t) * m + px, lerp(5, -1, t) * m + py * 0.6, 1.02),
      opacity: 1,
      filter: "none",
    },
    near: {
      visible: true,
      transform: translate3d(lerp(-4, -15, t) * m + px * 2.0, lerp(-2, 4, t) * m + py * 1.15, 1.04),
      opacity: 1,
      filter: "none",
    },
  };
}

function computeScene4(p: number, px: number, py: number, reducedMotion: boolean): SceneFrame {
  if (p < 0.615 || p >= 0.845) return hiddenScene();
  const t = rangeProgress(p, 0.62, 0.82);
  const m = reducedMotion ? 0 : 1;

  return {
    visible: true,
    clipPath: "none",
    scene: {
      visible: true,
      transform: translate3d(lerp(1.8, -2, t) * m + px * -0.45, lerp(-0.8, 1.2, t) * m + py * -0.35, 1.05 + t * 0.05 * m),
      opacity: 1,
      filter: "none",
    },
    mid: {
      visible: true,
      transform: translate3d(lerp(5, -2.5, t) * m + px * 1.1, lerp(6, -1.5, t) * m + py * 0.7, 1.02),
      opacity: 1,
      filter: "none",
    },
    near: {
      visible: true,
      transform: translate3d(lerp(4, 16, t) * m + px * 1.9, lerp(0, -3, t) * m + py * 1.1, 1.04),
      opacity: 1,
      filter: "none",
    },
  };
}

function computeScene5(p: number, px: number, py: number, reducedMotion: boolean): SceneFrame {
  if (p < 0.78) return hiddenScene();
  const wipeIn = rangeProgress(p, 0.78, 0.85);
  const spinePct = clamp01((50 + lerp(76, -76, wipeIn)) / 100) * 100;
  const clipPath = wipeIn < 1 ? `inset(0 0 0 ${spinePct.toFixed(2)}%)` : "none";
  const t = rangeProgress(p, 0.82, 1.0);
  const m = reducedMotion ? 0 : 1;

  return {
    visible: true,
    clipPath,
    scene: {
      visible: true,
      transform: translate3d(px * -0.4, lerp(1.5, -1.2, t) * m + py * -0.35, 1.07 - t * 0.04 * m),
      opacity: 1,
      filter: "none",
    },
    mid: {
      visible: true,
      transform: translate3d(lerp(-3, -10, t) * m + px, lerp(4, 9, t) * m + py * 0.65, 1.02),
      opacity: 1,
      filter: "none",
    },
    near: {
      visible: true,
      transform: translate3d(lerp(14, 24, t) * m + px * 1.85, lerp(-6, -14, t) * m + py * 1.05, 1.02),
      opacity: 1,
      filter: "none",
    },
  };
}

function computeWipes(p: number, reducedMotion: boolean): WipeFrame {
  if (reducedMotion) {
    return {
      pierVisible: false,
      pierTransform: "translate3d(120%, 0, 0)",
      slabVisible: false,
      slabTransform: "translate3d(0, 120%, 0)",
      doorsVisible: false,
      doorLeftTransform: "translate3d(-110%, 0, 0)",
      doorRightTransform: "translate3d(110%, 0, 0)",
    };
  }

  const pier1Active = p >= 0.18 && p <= 0.25;
  const pier2Active = p >= 0.78 && p <= 0.85;
  const pierVisible = pier1Active || pier2Active;
  const pierProgress = pier1Active ? rangeProgress(p, 0.18, 0.25) : rangeProgress(p, 0.78, 0.85);
  const pierTx = lerp(76, -76, pierProgress);

  const slabVisible = p >= 0.38 && p <= 0.45;
  const slabTy = lerp(74, -74, rangeProgress(p, 0.38, 0.45));

  const doorsVisible = p >= 0.58 && p <= 0.65;
  const doorProgress = rangeProgress(p, 0.58, 0.65);
  const closeAmt = smoothstep(0, 0.42, doorProgress);
  const openAmt = smoothstep(0.58, 1, doorProgress);
  const doorOffset = doorProgress < 0.5 ? lerp(54, 0, closeAmt) : lerp(0, 56, openAmt);

  return {
    pierVisible,
    pierTransform: translate3d(pierTx, 0, 1.04),
    slabVisible,
    slabTransform: translate3d(0, slabTy, 1.04),
    doorsVisible,
    doorLeftTransform: translate3d(-doorOffset, 0, 1.02),
    doorRightTransform: translate3d(doorOffset, 0, 1.02),
  };
}

export function computeStageFrame(
  rawP: number,
  pointerX: number,
  pointerY: number,
  reducedMotion: boolean,
): StageFrame {
  const p = clamp01(rawP);
  const px = reducedMotion ? 0 : pointerX;
  const py = reducedMotion ? 0 : pointerY;

  const s1 = computeScene1(p, px, py, reducedMotion);
  const s2 = computeScene2(p, px, py, reducedMotion);
  const s3 = computeScene3(p, px, py, reducedMotion);
  const s4 = computeScene4(p, px, py, reducedMotion);
  const s5 = computeScene5(p, px, py, reducedMotion);

  return {
    p,
    showChrome: p > 0.04,
    coverTitle: s1.coverTitle,
    scenes: [s1.scene, s2, s3, s4, s5],
    wipes: computeWipes(p, reducedMotion),
    beats: [
      computeBeat(p, { fadeInStart: 0, fadeInEnd: 0, fadeOutStart: 0.135, fadeOutEnd: 0.175 }, reducedMotion),
      computeBeat(p, { fadeInStart: 0.23, fadeInEnd: 0.265, fadeOutStart: 0.345, fadeOutEnd: 0.378 }, reducedMotion),
      computeBeat(p, { fadeInStart: 0.43, fadeInEnd: 0.465, fadeOutStart: 0.545, fadeOutEnd: 0.578 }, reducedMotion),
      computeBeat(p, { fadeInStart: 0.64, fadeInEnd: 0.675, fadeOutStart: 0.745, fadeOutEnd: 0.778 }, reducedMotion),
      computeBeat(p, { fadeInStart: 0.84, fadeInEnd: 0.885, fadeOutStart: 1.1, fadeOutEnd: 1.2, centered: true }, reducedMotion),
    ],
    footer: computeBeat(p, { fadeInStart: 0.885, fadeInEnd: 0.93, fadeOutStart: 1.1, fadeOutEnd: 1.2 }, reducedMotion),
  };
}
