"use client";

import type React from "react";
import type { SceneDomRefs } from "./stage-dom";
import { layerSrc, layerSrcSet } from "./layer-src";
import { CivyWordmark } from "@/components/brand/CivyLogo";

export interface SceneAssetSpec {
  id: string;
  sceneFile: string;
  midFile: string;
  nearFile: string;
  alt: string;
}

export const SCENE_ASSETS: readonly SceneAssetSpec[] = [
  {
    id: "s1",
    sceneFile: "s1-scene.webp",
    midFile: "s1-mid.webp",
    nearFile: "s1-near.webp",
    alt: "Sunlit deep pine architectural gallery",
  },
  {
    id: "s2",
    sceneFile: "s2-scene.webp",
    midFile: "s2-mid.webp",
    nearFile: "s2-near.webp",
    alt: "Travertine drafting desk with cotton rag paper",
  },
  {
    id: "s3",
    sceneFile: "s3-scene.webp",
    midFile: "s3-mid.webp",
    nearFile: "s3-near.webp",
    alt: "Sunlit arched glass architectural atrium",
  },
  {
    id: "s4",
    sceneFile: "s4-scene.webp",
    midFile: "s4-mid.webp",
    nearFile: "s4-near.webp",
    alt: "Archival room with smoked oak flat-file cabinets",
  },
  {
    id: "s5",
    sceneFile: "s5-scene.webp",
    midFile: "s5-mid.webp",
    nearFile: "s5-near.webp",
    alt: "Golden hour terrace overlooking pine valley",
  },
];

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
        src={layerSrc("w1-pier.webp")}
        srcSet={layerSrcSet("w1-pier.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-wipe-layer"
        style={{ zIndex: 25, visibility: "hidden" }}
      />
      <img
        ref={slabRef}
        src={layerSrc("w2-slab.webp")}
        srcSet={layerSrcSet("w2-slab.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-wipe-layer"
        style={{ zIndex: 26, visibility: "hidden" }}
      />
      <img
        ref={doorLeftRef}
        src={layerSrc("w3-door-left.webp")}
        srcSet={layerSrcSet("w3-door-left.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-wipe-layer"
        style={{ zIndex: 27, visibility: "hidden" }}
      />
      <img
        ref={doorRightRef}
        src={layerSrc("w3-door-right.webp")}
        srcSet={layerSrcSet("w3-door-right.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-wipe-layer"
        style={{ zIndex: 27, visibility: "hidden" }}
      />
    </>
  );
}

function SceneLayerStack({
  asset,
  index,
  mounted,
  coverTitleRef,
  onBindStack,
  onBindImg,
}: {
  asset: SceneAssetSpec;
  index: number;
  mounted: boolean;
  coverTitleRef: React.RefObject<HTMLDivElement | null>;
  onBindStack: (el: HTMLDivElement | null) => void;
  onBindImg: (key: "scene" | "mid" | "near") => (el: HTMLImageElement | null) => void;
}): React.JSX.Element {
  const isHero = index === 0;
  const decodingMode = isHero ? "sync" : "async";
  const priorityMode = isHero ? "high" : "low";

  return (
    <div
      ref={onBindStack}
      className="civy-scene-stack"
      style={{ zIndex: 10 + index, visibility: isHero ? "visible" : "hidden" }}
    >
      {mounted ? (
        <img
          ref={onBindImg("scene")}
          src={layerSrc(asset.sceneFile)}
          srcSet={layerSrcSet(asset.sceneFile)}
          sizes="100vw"
          alt={asset.alt}
          className="civy-layer-img"
          style={{ zIndex: 1 }}
          decoding={decodingMode}
          fetchPriority={priorityMode}
        />
      ) : null}
      {isHero ? (
        <div ref={coverTitleRef} className="civy-cover-monument" aria-hidden="true">
          <CivyWordmark mode="ink" className="civy-cover-wordmark" />
        </div>
      ) : null}
      {mounted ? (
        <>
          <img
            ref={onBindImg("mid")}
            src={layerSrc(asset.midFile)}
            srcSet={layerSrcSet(asset.midFile)}
            sizes="100vw"
            alt=""
            aria-hidden="true"
            className="civy-layer-img"
            style={{ zIndex: 3 }}
            decoding={decodingMode}
            fetchPriority={priorityMode}
          />
          <img
            ref={onBindImg("near")}
            src={layerSrc(asset.nearFile)}
            srcSet={layerSrcSet(asset.nearFile)}
            sizes="100vw"
            alt=""
            aria-hidden="true"
            className="civy-layer-img"
            style={{ zIndex: 4 }}
            decoding={decodingMode}
            fetchPriority={priorityMode}
          />
        </>
      ) : null}
    </div>
  );
}

export interface StageCanvasProps {
  deferredReady: boolean;
  sceneRefs: React.RefObject<SceneDomRefs[]>;
  coverTitleRef: React.RefObject<HTMLDivElement | null>;
  pierRef: React.RefObject<HTMLImageElement | null>;
  slabRef: React.RefObject<HTMLImageElement | null>;
  doorLeftRef: React.RefObject<HTMLImageElement | null>;
  doorRightRef: React.RefObject<HTMLImageElement | null>;
}

export function StageCanvas({
  deferredReady,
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
  const bindImg = (index: number) => (key: "scene" | "mid" | "near") => (el: HTMLImageElement | null) => {
    const slot = sceneRefs.current[index];
    if (slot) slot[key] = el;
  };

  return (
    <main className="civy-stage-fixed" aria-label="civy.live showcase">
      <div className="civy-stage-canvas">
        {SCENE_ASSETS.map((asset, index) => (
          <SceneLayerStack
            key={asset.id}
            asset={asset}
            index={index}
            mounted={index === 0 || deferredReady}
            coverTitleRef={coverTitleRef}
            onBindStack={bindStack(index)}
            onBindImg={bindImg(index)}
          />
        ))}
        {deferredReady ? (
          <WipeOverlays
            pierRef={pierRef}
            slabRef={slabRef}
            doorLeftRef={doorLeftRef}
            doorRightRef={doorRightRef}
          />
        ) : null}
      </div>
    </main>
  );
}
