"use client";

import type React from "react";
import { useCallback, useRef, useState } from "react";
import type { SceneDomRefs } from "./stage-dom";
import { useStageController } from "./useStageController";
import { SCENE_ASSETS, StageCanvas } from "./StageCanvas";
import { LandingCornerChrome } from "./LandingCornerChrome";
import { LandingCopyBeats } from "./LandingCopyBeats";
import { LandingDialogs, type LandingDialogKind } from "./LandingDialogs";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";

function StageLoader({
  loaderRef,
  progressRef,
}: {
  loaderRef: React.RefObject<HTMLDivElement | null>;
  progressRef: React.RefObject<HTMLDivElement | null>;
}): React.JSX.Element {
  return (
    <>
      <div id="stage-loader" ref={loaderRef} className="civy-stage-loader" data-ready="false">
        <CivyHorizontalLockup mode="ink" markClassName="h-12 w-auto" textClassName="text-4xl sm:text-5xl" />
      </div>
      <div
        ref={progressRef}
        className="civy-progress-hairline"
        style={{ opacity: 0, transform: "scaleX(0)" }}
      />
    </>
  );
}

export function LandingStage(): React.JSX.Element {
  const [showChrome, setShowChrome] = useState(false);
  const [activeBeat, setActiveBeat] = useState(0);
  const [deferredReady, setDeferredReady] = useState(false);
  const [activeDialog, setActiveDialog] = useState<LandingDialogKind>("none");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const coverTitleRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<SceneDomRefs[]>(
    SCENE_ASSETS.map(() => ({ stack: null, scene: null, mid: null, near: null })),
  );
  const pierRef = useRef<HTMLImageElement | null>(null);
  const slabRef = useRef<HTMLImageElement | null>(null);
  const doorLeftRef = useRef<HTMLImageElement | null>(null);
  const doorRightRef = useRef<HTMLImageElement | null>(null);
  const beatRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);
  const footerRef = useRef<HTMLElement | null>(null);

  const getDomRefs = useCallback(
    () => ({
      progress: progressRef.current,
      coverTitle: coverTitleRef.current,
      scenes: sceneRefs.current,
      pier: pierRef.current,
      slab: slabRef.current,
      doorLeft: doorLeftRef.current,
      doorRight: doorRightRef.current,
      beats: beatRefs.current,
      footer: footerRef.current,
    }),
    [],
  );

  useStageController({
    rootRef,
    loaderRef,
    getDomRefs,
    deferredReady,
    onChromeChange: setShowChrome,
    onActiveBeatChange: setActiveBeat,
    onDeferredReady: () => { setDeferredReady(true); },
  });

  const handleReturnTop = useCallback(() => {
    const reduced = rootRef.current?.dataset.reducedMotion === "true";
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, []);

  const openPricing = (): void => { setActiveDialog("pricing"); };
  const openFaq = (): void => { setActiveDialog("faq"); };
  const closeDialog = (): void => { setActiveDialog("none"); };

  return (
    <div ref={rootRef} className="civy-parallax-root">
      <StageLoader loaderRef={loaderRef} progressRef={progressRef} />
      <LandingCornerChrome visible={showChrome} onReturnTop={handleReturnTop} onOpenPricing={openPricing} />
      <StageCanvas
        deferredReady={deferredReady}
        sceneRefs={sceneRefs}
        coverTitleRef={coverTitleRef}
        pierRef={pierRef}
        slabRef={slabRef}
        doorLeftRef={doorLeftRef}
        doorRightRef={doorRightRef}
      />
      <LandingCopyBeats
        activeBeat={activeBeat}
        deferredReady={deferredReady}
        onBeatRef={(index, el) => { beatRefs.current[index] = el; }}
        onFooterRef={(el) => { footerRef.current = el; }}
        onOpenPricing={openPricing}
        onOpenFaq={openFaq}
      />
      <LandingDialogs activeDialog={activeDialog} onClose={closeDialog} />
    </div>
  );
}
