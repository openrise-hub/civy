"use client";

import { useEffect, useRef } from "react";
import { clamp01, computeStageFrame, type StageFrame } from "./stage-math";
import {
  applyStageFrameToDom,
  collectQaTextBoxes,
  type QaTextBox,
  type SceneDomRefs,
  type StageDomRefs,
} from "./stage-dom";

declare global {
  interface Window {
    __QA_TEXT_BOXES__?: QaTextBox[];
  }
}

interface QaParams {
  pOverride: number | null;
  screenshot: boolean;
  reducedMotion: boolean;
}

function readQaParams(): QaParams {
  const params = new URLSearchParams(window.location.search);
  const rawP = params.get("p");
  const parsedP = rawP !== null ? Number.parseFloat(rawP) : Number.NaN;
  const mediaReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    pOverride: Number.isFinite(parsedP) ? clamp01(parsedP) : null,
    screenshot: params.get("screenshot") === "1",
    reducedMotion: params.get("reducedMotion") === "1" || mediaReduced,
  };
}

function waitForImagesReady(images: (HTMLImageElement | null)[]): Promise<void> {
  const pending = images
    .filter((img): img is HTMLImageElement => img !== null)
    .map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = (): void => {
          img.removeEventListener("load", done);
          img.removeEventListener("error", done);
          resolve();
        };
        img.addEventListener("load", done);
        img.addEventListener("error", done);
      });
    });
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 2500);
  });
  return Promise.race([Promise.all(pending).then(() => undefined), timeout]);
}

function warmDecodeOffscreen(scenes: SceneDomRefs[], wipes: (HTMLImageElement | null)[]): void {
  const sceneImgs = scenes
    .slice(1)
    .flatMap((s) => [s.scene, s.mid, s.near])
    .filter((img): img is HTMLImageElement => img !== null);
  const wipeImgs = wipes.filter((img): img is HTMLImageElement => img !== null);
  for (const img of [...sceneImgs, ...wipeImgs]) {
    void img.decode().catch(() => undefined);
  }
}

function resolvePrimaryBeat(frame: StageFrame): number {
  let bestIdx = 0;
  let bestOpacity = -1;
  for (let i = 0; i < frame.beats.length; i++) {
    const beat = frame.beats[i];
    if (beat && beat.visible && beat.opacity > bestOpacity) {
      bestOpacity = beat.opacity;
      bestIdx = i;
    }
  }
  return bestOpacity > 0.08 ? bestIdx : 0;
}

function finalizeScreenshotReady(renderNow: () => void): void {
  void document.fonts.ready.then(() => {
    renderNow();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.__QA_TEXT_BOXES__ = collectQaTextBoxes();
        document.body.id = "screenshot-ready";
      });
    });
  });
}

interface StageControllerOptions {
  rootRef: React.RefObject<HTMLDivElement | null>;
  loaderRef: React.RefObject<HTMLDivElement | null>;
  getDomRefs: () => StageDomRefs;
  deferredReady: boolean;
  onChromeChange: (visible: boolean) => void;
  onActiveBeatChange: (beat: number) => void;
  onDeferredReady: () => void;
}

function applyQaDomFlags(
  root: HTMLDivElement | null,
  loader: HTMLDivElement | null,
  qa: QaParams,
): void {
  if ((qa.screenshot || window.__CIVY_DOOR_TRANSITION__) && loader) {
    loader.dataset.instant = "true";
    loader.dataset.ready = "true";
    loader.setAttribute("aria-hidden", "true");
  }
  if (qa.reducedMotion && root) root.dataset.reducedMotion = "true";
}

function getBootImages(dom: StageDomRefs): (HTMLImageElement | null)[] {
  const beat0 = dom.scenes[0];
  if (!beat0) return [];
  return [beat0.scene, beat0.mid, beat0.near];
}

interface StageLoopCallbacks {
  getDomRefs: () => StageDomRefs;
  chromeVisibleRef: React.RefObject<boolean>;
  activeBeatRef: React.RefObject<number>;
  onChromeChange: (visible: boolean) => void;
  onActiveBeatChange: (beat: number) => void;
}

function attachStageLoop(qa: QaParams, callbacks: StageLoopCallbacks): () => void {
  let rafId = 0;
  let currentP = qa.pOverride ?? 0;
  let targetP = currentP;
  let currentPx = 0;
  let currentPy = 0;
  let targetPx = 0;
  let targetPy = 0;
  const isCoarse = window.matchMedia("(pointer: coarse)").matches;
  const pointerDisabled = isCoarse || qa.reducedMotion || qa.screenshot;
  const baseSmooth = isCoarse ? 0.24 : 0.12;
  const smooth = qa.screenshot || qa.reducedMotion ? 1 : baseSmooth;
  let stableHeight = window.innerHeight;
  let lastWidth = window.innerWidth;

  const readScrollP = (): number => {
    if (qa.pOverride !== null) return qa.pOverride;
    const viewportH = isCoarse ? stableHeight : window.innerHeight;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportH);
    return clamp01(window.scrollY / maxScroll);
  };

  const renderFrame = (pVal: number, pxVal: number, pyVal: number): void => {
    const frame = computeStageFrame(pVal, pxVal, pyVal, qa.reducedMotion);
    applyStageFrameToDom(callbacks.getDomRefs(), frame);
    if (frame.showChrome !== callbacks.chromeVisibleRef.current) {
      callbacks.chromeVisibleRef.current = frame.showChrome;
      callbacks.onChromeChange(frame.showChrome);
    }
    const nextBeat = resolvePrimaryBeat(frame);
    if (nextBeat !== callbacks.activeBeatRef.current) {
      callbacks.activeBeatRef.current = nextBeat;
      callbacks.onActiveBeatChange(nextBeat);
    }
  };

  const tick = (): void => {
    rafId = 0;
    currentP += (targetP - currentP) * smooth;
    currentPx += (targetPx - currentPx) * 0.08;
    currentPy += (targetPy - currentPy) * 0.08;
    const pDone = Math.abs(targetP - currentP) < 0.0002;
    const ptrDone =
      Math.abs(targetPx - currentPx) < 0.001 && Math.abs(targetPy - currentPy) < 0.001;
    if (pDone && ptrDone) {
      currentP = targetP;
      currentPx = targetPx;
      currentPy = targetPy;
      renderFrame(currentP, currentPx, currentPy);
      return;
    }
    renderFrame(currentP, currentPx, currentPy);
    rafId = window.requestAnimationFrame(tick);
  };

  const wakeLoop = (): void => {
    if (rafId === 0) rafId = window.requestAnimationFrame(tick);
  };

  const onScroll = (): void => {
    targetP = readScrollP();
    wakeLoop();
  };

  const onResize = (): void => {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    if (nextWidth !== lastWidth || Math.abs(nextHeight - stableHeight) > 140) {
      lastWidth = nextWidth;
      stableHeight = nextHeight;
    }
    targetP = readScrollP();
    wakeLoop();
  };

  const onPointerMove = (e: PointerEvent): void => {
    if (pointerDisabled) return;
    targetPx = (e.clientX / window.innerWidth - 0.5) * 2;
    targetPy = (e.clientY / window.innerHeight - 0.5) * 2;
    wakeLoop();
  };

  targetP = readScrollP();
  currentP = targetP;
  renderFrame(currentP, 0, 0);

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  return () => {
    if (rafId !== 0) window.cancelAnimationFrame(rafId);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointerMove);
  };
}

export function useStageController({
  rootRef,
  loaderRef,
  getDomRefs,
  deferredReady,
  onChromeChange,
  onActiveBeatChange,
  onDeferredReady,
}: StageControllerOptions): void {
  const chromeVisibleRef = useRef(false);
  const activeBeatRef = useRef(0);
  const deferredCbRef = useRef(onDeferredReady);

  useEffect(() => {
    deferredCbRef.current = onDeferredReady;
  }, [onDeferredReady]);

  useEffect(() => {
    const qa = readQaParams();
    applyQaDomFlags(rootRef.current, loaderRef.current, qa);
    const detach = attachStageLoop(qa, {
      getDomRefs,
      chromeVisibleRef,
      activeBeatRef,
      onChromeChange,
      onActiveBeatChange,
    });

    const dom = getDomRefs();
    if (qa.screenshot || (qa.pOverride !== null && qa.pOverride > 0.05)) {
      deferredCbRef.current();
    }

    void waitForImagesReady(getBootImages(dom)).then(() => {
      if (loaderRef.current) {
        loaderRef.current.dataset.ready = "true";
        loaderRef.current.setAttribute("aria-hidden", "true");
      }
      deferredCbRef.current();
      if (qa.screenshot) {
        finalizeScreenshotReady(() => {
          const pNow = qa.pOverride ?? 0;
          applyStageFrameToDom(getDomRefs(), computeStageFrame(pNow, 0, 0, qa.reducedMotion));
        });
      }
    });

    return detach;
  }, [getDomRefs, loaderRef, onActiveBeatChange, onChromeChange, rootRef]);

  useEffect(() => {
    if (!deferredReady) return;
    const qa = readQaParams();
    const pNow =
      qa.pOverride ??
      clamp01(
        window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
      );
    const dom = getDomRefs();
    applyStageFrameToDom(dom, computeStageFrame(pNow, 0, 0, qa.reducedMotion));
    warmDecodeOffscreen(dom.scenes, [dom.pier, dom.slab, dom.doorLeft, dom.doorRight]);
  }, [deferredReady, getDomRefs]);
}
