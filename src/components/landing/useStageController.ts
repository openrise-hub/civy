"use client";

import { useEffect, useRef } from "react";
import { clamp01, computeStageFrame } from "./stage-math";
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

function finalizeBoot(
  loader: HTMLDivElement | null,
  dom: StageDomRefs,
  qa: QaParams,
  renderNow: () => void,
): void {
  if (loader) {
    loader.dataset.ready = "true";
    loader.setAttribute("aria-hidden", "true");
  }
  warmDecodeOffscreen(dom.scenes, [dom.pier, dom.slab, dom.doorLeft, dom.doorRight]);
  if (!qa.screenshot) return;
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
  onChromeChange: (visible: boolean) => void;
}

function applyQaDomFlags(
  root: HTMLDivElement | null,
  loader: HTMLDivElement | null,
  qa: QaParams,
): void {
  if (qa.screenshot && loader) loader.dataset.instant = "true";
  if (qa.reducedMotion && root) root.dataset.reducedMotion = "true";
}

function getBootImages(dom: StageDomRefs): (HTMLImageElement | null)[] {
  const beat0 = dom.scenes[0];
  if (!beat0) return [];
  return [beat0.scene, beat0.mid, beat0.near];
}

function attachStageLoop(
  qa: QaParams,
  getDomRefs: () => StageDomRefs,
  chromeVisibleRef: React.RefObject<boolean>,
  onChromeChange: (visible: boolean) => void,
): () => void {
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
    applyStageFrameToDom(getDomRefs(), frame);
    if (frame.showChrome !== chromeVisibleRef.current) {
      chromeVisibleRef.current = frame.showChrome;
      onChromeChange(frame.showChrome);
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
  onChromeChange,
}: StageControllerOptions): void {
  const chromeVisibleRef = useRef(false);

  useEffect(() => {
    const qa = readQaParams();
    applyQaDomFlags(rootRef.current, loaderRef.current, qa);
    const detach = attachStageLoop(qa, getDomRefs, chromeVisibleRef, onChromeChange);

    const dom = getDomRefs();
    void waitForImagesReady(getBootImages(dom)).then(() => {
      const pNow = qa.pOverride ?? clamp01(
        window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
      );
      finalizeBoot(loaderRef.current, dom, qa, () => {
        const frame = computeStageFrame(pNow, 0, 0, qa.reducedMotion);
        applyStageFrameToDom(getDomRefs(), frame);
      });
    });

    return detach;
  }, [getDomRefs, loaderRef, onChromeChange, rootRef]);
}
