import type { BeatFrame, LayerTransform, SceneFrame, StageFrame } from "./stage-math";

export interface SceneDomRefs {
  stack: HTMLDivElement | null;
  scene: HTMLImageElement | null;
  mid: HTMLImageElement | null;
  near: HTMLImageElement | null;
}

export interface StageDomRefs {
  progress: HTMLDivElement | null;
  coverTitle: HTMLDivElement | null;
  scenes: SceneDomRefs[];
  pier: HTMLImageElement | null;
  slab: HTMLImageElement | null;
  doorLeft: HTMLImageElement | null;
  doorRight: HTMLImageElement | null;
  beats: (HTMLDivElement | null)[];
  footer: HTMLElement | null;
}

export interface QaTextBox {
  label: string;
  color: string;
  fontSize: number;
  fontWeight: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function applyLayer(el: HTMLElement | null, layer: LayerTransform): void {
  if (!el) return;
  if (!layer.visible) {
    el.style.visibility = "hidden";
    el.style.opacity = "0";
    el.style.filter = "none";
    el.style.willChange = "auto";
    return;
  }
  el.style.visibility = "visible";
  el.style.opacity = String(layer.opacity);
  el.style.transform = layer.transform;
  el.style.filter = layer.filter;
  el.style.willChange = "transform";
}

function applyScene(refs: SceneDomRefs | undefined, frame: SceneFrame): void {
  if (!refs?.stack) return;
  if (!frame.visible) {
    refs.stack.style.visibility = "hidden";
    refs.stack.style.clipPath = "none";
    applyLayer(refs.scene, frame.scene);
    applyLayer(refs.mid, frame.mid);
    applyLayer(refs.near, frame.near);
    return;
  }
  refs.stack.style.visibility = "visible";
  refs.stack.style.clipPath = frame.clipPath;
  applyLayer(refs.scene, frame.scene);
  applyLayer(refs.mid, frame.mid);
  applyLayer(refs.near, frame.near);
}

function applyWipeElement(el: HTMLImageElement | null, visible: boolean, transform: string): void {
  if (!el) return;
  if (!visible) {
    el.style.visibility = "hidden";
    el.style.willChange = "auto";
    return;
  }
  el.style.visibility = "visible";
  el.style.transform = transform;
  el.style.willChange = "transform";
}

function applyBeat(el: HTMLElement | null, frame: BeatFrame): void {
  if (!el) return;
  if (!frame.visible) {
    el.style.visibility = "hidden";
    el.style.opacity = "0";
    el.dataset.interactive = "false";
    el.setAttribute("aria-hidden", "true");
    return;
  }
  el.style.visibility = "visible";
  el.style.opacity = String(frame.opacity);
  el.style.transform = frame.transform;
  el.dataset.interactive = frame.interactive ? "true" : "false";
  el.setAttribute("aria-hidden", "false");
}

export function applyStageFrameToDom(dom: StageDomRefs, frame: StageFrame): void {
  if (dom.progress) {
    dom.progress.style.opacity = frame.showChrome ? "0.7" : "0";
    dom.progress.style.transform = `scaleX(${frame.p.toFixed(4)})`;
  }

  applyLayer(dom.coverTitle, frame.coverTitle);

  for (let i = 0; i < frame.scenes.length; i++) {
    const sceneFrame = frame.scenes[i];
    if (sceneFrame) {
      applyScene(dom.scenes[i], sceneFrame);
    }
  }

  applyWipeElement(dom.pier, frame.wipes.pierVisible, frame.wipes.pierTransform);
  applyWipeElement(dom.slab, frame.wipes.slabVisible, frame.wipes.slabTransform);
  applyWipeElement(dom.doorLeft, frame.wipes.doorsVisible, frame.wipes.doorLeftTransform);
  applyWipeElement(dom.doorRight, frame.wipes.doorsVisible, frame.wipes.doorRightTransform);

  for (let i = 0; i < frame.beats.length; i++) {
    const beatFrame = frame.beats[i];
    if (beatFrame) {
      applyBeat(dom.beats[i] ?? null, beatFrame);
    }
  }

  applyBeat(dom.footer, frame.footer);
}

function isNodeVisible(node: HTMLElement): boolean {
  const style = window.getComputedStyle(node);
  if (style.visibility === "hidden" || Number.parseFloat(style.opacity) < 0.25) return false;
  const parentBeat = node.closest<HTMLElement>(".civy-beat, .civy-cover-monument");
  if (!parentBeat) return true;
  const pStyle = window.getComputedStyle(parentBeat);
  return pStyle.visibility !== "hidden" && Number.parseFloat(pStyle.opacity) >= 0.25;
}

export function collectQaTextBoxes(): QaTextBox[] {
  const selectors = ".civy-beat-headline, .civy-beat-body, .civy-locale-sample, .civy-cover-wordmark";
  const nodes = document.querySelectorAll<HTMLElement>(selectors);
  const boxes: QaTextBox[] = [];
  for (const node of nodes) {
    if (!isNodeVisible(node)) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;
    const style = window.getComputedStyle(node);
    boxes.push({
      label: node.textContent.trim().slice(0, 42),
      color: style.color,
      fontSize: Number.parseFloat(style.fontSize) || 16,
      fontWeight: Number.parseInt(style.fontWeight, 10) || 400,
      x0: Math.round(rect.left),
      y0: Math.round(rect.top),
      x1: Math.round(rect.right),
      y1: Math.round(rect.bottom),
    });
  }
  return boxes;
}
