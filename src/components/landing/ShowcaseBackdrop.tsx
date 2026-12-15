"use client";

import type React from "react";
import { layerSrc, layerSrcSet } from "./layer-src";
import { useParallaxTrack } from "./useParallaxScene";

export function ShowcaseBackdrop({
  galleryActive,
}: {
  galleryActive: boolean;
}): React.JSX.Element {
  const { containerRef, mediaRef } = useParallaxTrack<HTMLDivElement, HTMLImageElement>(20, 1.05);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div ref={containerRef} className="sticky top-0 h-screen min-h-[760px] w-full overflow-hidden">
        <div className="relative h-full w-full rtl:-scale-x-100">
          <img
            ref={mediaRef}
            src={layerSrc("s2-scene.webp")}
            srcSet={layerSrcSet("s2-scene.webp")}
            sizes="100vw"
            alt=""
            loading="eager"
            className="h-full w-full object-cover object-right-bottom"
          />
          <div className="civy-gallery-scrim civy-dark-grid absolute inset-0" />
          <div className="absolute inset-0 bg-[#0B1215]/70 md:hidden" />
        </div>
        <div
          className={`absolute inset-0 bg-[#0B1215] transition-opacity duration-500 ${
            galleryActive ? "opacity-30" : "opacity-0"
          }`}
        />
      </div>
    </div>
  );
}
