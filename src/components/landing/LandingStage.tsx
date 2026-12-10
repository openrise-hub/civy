"use client";

import type React from "react";
import { useCallback, useRef, useState } from "react";
import type { SceneDomRefs } from "./stage-dom";
import { useStageController } from "./useStageController";
import { LandingCornerChrome } from "./LandingCornerChrome";
import { LandingCopyBeats } from "./LandingCopyBeats";
import { LandingDialogs, type LandingDialogKind } from "./LandingDialogs";
import { CivyHorizontalLockup, CivyWordmark } from "@/components/brand/CivyLogo";

interface SceneAssetSpec {
  id: string;
  sceneSrc: string;
  midSrc: string;
  nearSrc: string;
  alt: string;
}

const SCENE_ASSETS: readonly SceneAssetSpec[] = [
  {
    id: "s1",
    sceneSrc: "/landing/layers/s1-scene.webp",
    midSrc: "/landing/layers/s1-mid.webp",
    nearSrc: "/landing/layers/s1-near.webp",
    alt: "Sunlit deep pine architectural studio gallery",
  },
  {
    id: "s2",
    sceneSrc: "/landing/layers/s2-scene.webp",
    midSrc: "/landing/layers/s2-mid.webp",
    nearSrc: "/landing/layers/s2-near.webp",
    alt: "Architect travertine drafting studio with cotton rag paper",
  },
  {
    id: "s3",
    sceneSrc: "/landing/layers/s3-scene.webp",
    midSrc: "/landing/layers/s3-mid.webp",
    nearSrc: "/landing/layers/s3-near.webp",
    alt: "Sunlit arched glass architectural atrium",
  },
  {
    id: "s4",
    sceneSrc: "/landing/layers/s4-scene.webp",
    midSrc: "/landing/layers/s4-mid.webp",
    nearSrc: "/landing/layers/s4-near.webp",
    alt: "Museum archival studio with smoked oak flat-file cabinets",
  },
  {
    id: "s5",
    sceneSrc: "/landing/layers/s5-scene.webp",
    midSrc: "/landing/layers/s5-mid.webp",
    nearSrc: "/landing/layers/s5-near.webp",
    alt: "Golden hour penthouse terrace overlooking pine valley",
  },
];

interface StageCanvasProps {
  sceneRefs: React.RefObject<SceneDomRefs[]>;
  coverTitleRef: React.RefObject<HTMLDivElement | null>;
  pierRef: React.RefObject<HTMLImageElement | null>;
  slabRef: React.RefObject<HTMLImageElement | null>;
  doorLeftRef: React.RefObject<HTMLImageElement | null>;
  doorRightRef: React.RefObject<HTMLImageElement | null>;
}

function WipeOverlays({
  pierRef,
  slabRef,
  doorLeftRef,
  doorRightRef,
}: {
  pierRef: React.RefObject<HTMLImageElement | null>;
  slabRef: React.RefObject<HTMLImageElement | null>;
  doorLeftRef: React.RefObject<HTMLImageElement | null>;
  doorRightRef: React.RefObject<HTMLImageElement | null>;
}): React.JSX.Element {
  return (
    <>
      <img
        ref={pierRef}
        src="/landing/layers/w1-pier.webp"
        alt=""
        aria-hidden="true"
        className="civy-wipe-layer"
        style={{ zIndex: 25, visibility: "hidden" }}
      />
      <img
        ref={slabRef}
        src="/landing/layers/w2-slab.webp"
        alt=""
        aria-hidden="true"
        className="civy-wipe-layer"
        style={{ zIndex: 26, visibility: "hidden" }}
      />
      <img
        ref={doorLeftRef}
        src="/landing/layers/w3-door-left.webp"
        alt=""
        aria-hidden="true"
        className="civy-wipe-layer"
        style={{ zIndex: 27, visibility: "hidden" }}
      />
      <img
        ref={doorRightRef}
        src="/landing/layers/w3-door-right.webp"
        alt=""
        aria-hidden="true"
        className="civy-wipe-layer"
        style={{ zIndex: 27, visibility: "hidden" }}
      />
    </>
  );
}

function StageCanvas({
  sceneRefs,
  coverTitleRef,
  pierRef,
  slabRef,
  doorLeftRef,
  doorRightRef,
}: StageCanvasProps): React.JSX.Element {
  const bindStack = (index: number) => (el: HTMLDivElement | null) => {
    const slot = sceneRefs.current[index];
    if (slot) slot.stack = el;
  };
  const bindImg = (index: number, key: "scene" | "mid" | "near") => (el: HTMLImageElement | null) => {
    const slot = sceneRefs.current[index];
    if (slot) slot[key] = el;
  };

  return (
    <main className="civy-stage-fixed" aria-label="civy.live showcase">
      <div className="civy-stage-canvas">
        {SCENE_ASSETS.map((asset, index) => (
          <div
            key={asset.id}
            ref={bindStack(index)}
            className="civy-scene-stack"
            style={{ zIndex: 10 + index, visibility: index === 0 ? "visible" : "hidden" }}
          >
            <img
              ref={bindImg(index, "scene")}
              src={asset.sceneSrc}
              alt={asset.alt}
              className="civy-layer-img"
              style={{ zIndex: 1 }}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
            {index === 0 ? (
              <div ref={coverTitleRef} className="civy-cover-monument" aria-hidden="true">
                <CivyWordmark mode="ink" className="civy-cover-wordmark" />
              </div>
            ) : null}
            <img
              ref={bindImg(index, "mid")}
              src={asset.midSrc}
              alt=""
              aria-hidden="true"
              className="civy-layer-img"
              style={{ zIndex: 3 }}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
            <img
              ref={bindImg(index, "near")}
              src={asset.nearSrc}
              alt=""
              aria-hidden="true"
              className="civy-layer-img"
              style={{ zIndex: 4 }}
              fetchPriority={index === 0 ? "high" : "auto"}
            />
          </div>
        ))}
        <WipeOverlays
          pierRef={pierRef}
          slabRef={slabRef}
          doorLeftRef={doorLeftRef}
          doorRightRef={doorRightRef}
        />
      </div>
    </main>
  );
}

export function LandingStage(): React.JSX.Element {
  const [showChrome, setShowChrome] = useState(false);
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
    onChromeChange: setShowChrome,
  });

  const handleReturnTop = useCallback(() => {
    const reduced = rootRef.current?.dataset.reducedMotion === "true";
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, []);

  return (
    <div ref={rootRef} className="civy-parallax-root">
      <div id="stage-loader" ref={loaderRef} className="civy-stage-loader" data-ready="false">
        <CivyHorizontalLockup mode="ink" markClassName="h-12 w-auto" textClassName="text-4xl sm:text-5xl" />
      </div>

      <div
        ref={progressRef}
        className="civy-progress-hairline"
        style={{ opacity: 0, transform: "scaleX(0)" }}
      />

      <LandingCornerChrome
        visible={showChrome}
        onReturnTop={handleReturnTop}
        onOpenPricing={() => {
          setActiveDialog("pricing");
        }}
      />

      <StageCanvas
        sceneRefs={sceneRefs}
        coverTitleRef={coverTitleRef}
        pierRef={pierRef}
        slabRef={slabRef}
        doorLeftRef={doorLeftRef}
        doorRightRef={doorRightRef}
      />

      <LandingCopyBeats
        onBeatRef={(index, el) => {
          beatRefs.current[index] = el;
        }}
        onFooterRef={(el) => {
          footerRef.current = el;
        }}
        onOpenPricing={() => {
          setActiveDialog("pricing");
        }}
        onOpenFaq={() => {
          setActiveDialog("faq");
        }}
      />

      <LandingDialogs
        activeDialog={activeDialog}
        onClose={() => {
          setActiveDialog("none");
        }}
      />
    </div>
  );
}
