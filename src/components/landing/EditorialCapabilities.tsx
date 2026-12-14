"use client";

import type React from "react";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CivyMonogram } from "@/components/brand/CivyLogo";
import { ArchivalVaultSpread } from "./ArchivalVaultSpread";
import { CapabilityLocaleCard } from "./CapabilityLocaleCard";
import { DemoQrCode } from "./DemoQrCode";
import { layerSrc, layerSrcSet } from "./layer-src";
import { useParallaxTrack } from "./useParallaxScene";
import { useScrollReveal } from "./useScrollReveal";

function FloatingRecruiterPreview({
  title,
}: {
  title: string;
}): React.JSX.Element {
  const displayRole = title.trim() || "Principal Product Architect";

  return (
    <div className="relative z-10 w-full max-w-[330px] rounded-2xl border border-white/70 bg-[#F7F6F2]/94 p-4 text-[#0B1215] shadow-[0_24px_60px_-20px_rgba(11,18,21,0.58)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DB] pb-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <CivyMonogram mode="paper" className="h-3.5 w-auto shrink-0" decorative />
          <span className="truncate font-semibold text-[#38474E]">civy.live/p/clara</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#059669]">
          <span aria-hidden="true" className="size-1.5 bg-[#059669]" />
          <span>Live</span>
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-extrabold tracking-tight text-[#0B1215]">
            Clara Lindqvist
          </div>
          <div className="mt-0.5 truncate text-xs font-semibold text-[#059669]">
            {displayRole}
          </div>
          <div className="mt-1.5 text-[11px] text-[#38474E]">
            Zurich · Permanent web &amp; print PDF
          </div>
        </div>
        <DemoQrCode className="size-16 shrink-0" />
      </div>
    </div>
  );
}

function LiveSyncSpreadCard({
  title,
  onChangeTitle,
}: {
  title: string;
  onChangeTitle: (next: string) => void;
}): React.JSX.Element {
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    if (typeof navigator !== "undefined") {
      void navigator.clipboard.writeText("https://civy.live/p/clara-lindqvist");
    }
    setCopied(true);
    window.setTimeout(() => { setCopied(false); }, 1800);
  };

  return (
    <div className="rounded-xl bg-white p-5 text-[#0B1215] shadow-xl">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DB] pb-3">
        <span className="truncate text-sm font-semibold text-[#38474E]">
          civy.live/p/clara
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="civy-press inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[#059669] hover:text-[#047857]"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>
      </div>

      <label className="mt-3.5 block space-y-1.5" htmlFor="spread-live-title">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#38474E]">Edit public role title</span>
          <span className="text-xs font-semibold text-[#059669]">Live synced</span>
        </div>
        <input
          id="spread-live-title"
          type="text"
          value={title}
          maxLength={42}
          onChange={(e) => { onChangeTitle(e.target.value); }}
          className="w-full rounded-lg border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-2 text-sm font-medium text-[#0B1215] outline-none transition-colors focus:border-[#0B1215] focus:bg-white"
        />
      </label>

      <p className="mt-3 truncate text-sm font-semibold text-[#0B1215]">
        Clara Lindqvist · <span className="text-[#059669]">{title.trim() || "Product Architect"}</span>
      </p>
    </div>
  );
}

function VillaWindowLiveSpread(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();
  const { containerRef, mediaRef } = useParallaxTrack<HTMLDivElement, HTMLImageElement>(24, 1.06);
  const [title, setTitle] = useState("Principal Product Architect");

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal relative overflow-hidden rounded-2xl border border-[#E5E3DB] bg-[#0B1215] lg:grid lg:min-h-[520px] lg:grid-cols-12"
    >
      <div
        ref={containerRef}
        className="relative flex min-h-[260px] w-full items-end justify-start overflow-hidden bg-[#101C1F] p-5 sm:min-h-[300px] sm:p-7 lg:static lg:col-span-6 lg:min-h-0"
      >
        <img
          ref={mediaRef}
          src={layerSrc("s3-scene.webp")}
          srcSet={layerSrcSet("s3-scene.webp")}
          sizes="(min-width: 1024px) 1280px, 100vw"
          alt="Sunlit arched architectural window overlooking the city"
          loading="eager"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-left"
        />
        <div className="civy-window-scrim pointer-events-none hidden lg:block lg:absolute lg:inset-0" aria-hidden="true" />
        <FloatingRecruiterPreview title={title} />
      </div>

      <div className="relative z-10 flex flex-col justify-center space-y-6 p-6 text-[#F7F6F2] sm:p-9 lg:col-span-6 lg:py-12 lg:pr-12">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#F7F6F2] sm:text-4xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          One link that never goes stale.
        </h2>
        <p className="text-base leading-relaxed text-[#E5E3DB]/90">
          Static attachments expire the moment you spot a typo or ship a new milestone. Edit once in Civy and keep every recruiter link synchronized alongside crisp PDF exports.
        </p>
        <LiveSyncSpreadCard title={title} onChangeTitle={setTitle} />
      </div>
    </div>
  );
}

function RefinementCard(): React.JSX.Element {
  const [refined, setRefined] = useState(true);

  return (
    <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E5E3DB] bg-white p-6 sm:p-8 lg:col-span-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3
            className="text-2xl font-extrabold tracking-[-0.03em] text-[#0B1215]"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            Clearer writing, clean PDFs.
          </h3>
          <div
            className="relative grid grid-cols-2 rounded-lg bg-[#EDEAE1] p-0.5"
            role="tablist"
            aria-label="Writing refinement state"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                refined ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              role="tab"
              aria-selected={!refined}
              onClick={() => { setRefined(false); }}
              className={`relative z-10 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                !refined ? "text-[#0B1215]" : "text-[#38474E]"
              }`}
            >
              Draft
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={refined}
              onClick={() => { setRefined(true); }}
              className={`relative z-10 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                refined ? "text-[#0B1215]" : "text-[#38474E]"
              }`}
            >
              Refined
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] p-4">
          <p key={refined ? "refined" : "draft"} className="civy-price-pop text-sm leading-relaxed text-[#0B1215]">
            {refined ? (
              <>
                Architected multi-brand design systems across{" "}
                <span className="font-semibold underline decoration-[#059669] decoration-2 underline-offset-4">
                  14 global markets, lifting activation by 38%
                </span>
                .
              </>
            ) : (
              "Built design systems for global teams and helped improve product onboarding."
            )}
          </p>
        </div>
      </div>

      <ul className="space-y-2.5 border-t border-[#E5E3DB] pt-4 text-sm text-[#38474E]">
        <li>Selectable vector text, never flattened page images</li>
        <li>Deterministic heading and date order for ATS parsers</li>
        <li>Single-click rewrite tightening built into every bullet</li>
      </ul>
    </div>
  );
}

function RefinementAndLocaleBento(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <RefinementCard />
      <CapabilityLocaleCard />
    </div>
  );
}

export function EditorialCapabilities(): React.JSX.Element {
  return (
    <section
      id="capabilities"
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10 md:space-y-8 md:py-12 lg:px-8"
    >
      <VillaWindowLiveSpread />
      <RefinementAndLocaleBento />
      <ArchivalVaultSpread />
    </section>
  );
}
