"use client";

import type React from "react";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CapabilityLocaleCard } from "./CapabilityLocaleCard";
import { layerSrc, layerSrcSet } from "./layer-src";
import { useScrollReveal } from "./useScrollReveal";

const VERSION_SNAPSHOTS = [
  {
    id: "v3",
    label: "Final",
    summary: "Quantified outcomes across 14 markets and switched to Executive typography.",
    source: "Tailored for Principal Role",
  },
  {
    id: "v2",
    label: "Tailored",
    summary: "Reordered Core Craft skills above Leadership for architecture applications.",
    source: "Manual revision",
  },
  {
    id: "v1",
    label: "Initial draft",
    summary: "Structured 6 years of work history imported cleanly from legacy PDF & YAML.",
    source: "Imported baseline",
  },
] as const;

function LiveSyncSpreadCard(): React.JSX.Element {
  const [title, setTitle] = useState("Principal Product Architect");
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
        <span className="text-[13px] font-medium text-[#38474E]">Edit public role title</span>
        <input
          id="spread-live-title"
          type="text"
          value={title}
          maxLength={42}
          onChange={(e) => { setTitle(e.target.value); }}
          className="w-full rounded-lg border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-2 text-sm font-medium text-[#0B1215] outline-none focus:border-[#0B1215] focus:bg-white"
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

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal relative overflow-hidden rounded-2xl border border-[#E5E3DB] bg-[#0B1215] lg:grid lg:min-h-[520px] lg:grid-cols-12"
    >
      <div className="relative h-60 w-full bg-[#101C1F] sm:h-72 lg:static lg:col-span-6 lg:h-auto">
        <img
          src={layerSrc("s3-scene.webp")}
          srcSet={layerSrcSet("s3-scene.webp")}
          sizes="(min-width: 1024px) 1280px, 100vw"
          alt="Sunlit arched architectural window overlooking the city"
          loading="eager"
          className="h-full w-full object-cover object-left lg:pointer-events-none lg:absolute lg:inset-0"
        />
        <div className="civy-window-scrim pointer-events-none hidden lg:block lg:absolute lg:inset-0" aria-hidden="true" />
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
        <LiveSyncSpreadCard />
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
          <div className="inline-flex rounded-lg bg-[#EDEAE1] p-0.5" role="tablist" aria-label="Writing refinement state">
            <button
              type="button"
              role="tab"
              aria-selected={!refined}
              onClick={() => { setRefined(false); }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                !refined ? "bg-white text-[#0B1215] shadow-xs" : "text-[#38474E]"
              }`}
            >
              Draft
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={refined}
              onClick={() => { setRefined(true); }}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                refined ? "bg-white text-[#0B1215] shadow-xs" : "text-[#38474E]"
              }`}
            >
              Refined
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] p-4">
          <p className="civy-blur-swap text-sm leading-relaxed text-[#0B1215]">
            {refined
              ? "Architected multi-brand design systems across 14 global markets, lifting activation by 38%."
              : "Built design systems for global teams and helped improve product onboarding."}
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

function ArchivalVaultSpread(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();
  const [activeVersion, setActiveVersion] = useState<string>("v3");

  const snapshot =
    VERSION_SNAPSHOTS.find((item) => item.id === activeVersion) ?? VERSION_SNAPSHOTS[0];

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E5E3DB] bg-white lg:grid-cols-12"
    >
      <div className="flex flex-col justify-between gap-6 p-6 sm:p-9 lg:col-span-5">
        <div className="space-y-4">
          <h2
            className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            Every revision preserved. Import in seconds.
          </h2>
          <p className="text-base leading-relaxed text-[#38474E]">
            Bring your existing career history from PDF, YAML, or JSON, organize tailored variants in folders, and restore any prior snapshot without losing a strong rewrite.
          </p>
        </div>

        <div className="space-y-3 border-t border-[#E5E3DB] pt-5">
          <div className="flex flex-wrap items-center gap-5" role="tablist" aria-label="Version snapshot history">
            {VERSION_SNAPSHOTS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeVersion === item.id}
                onClick={() => { setActiveVersion(item.id); }}
                className={`border-b-2 pb-1 text-sm font-semibold transition-colors ${
                  activeVersion === item.id
                    ? "border-[#059669] text-[#0B1215]"
                    : "border-transparent text-[#38474E] hover:text-[#0B1215]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] p-4">
            <div className="text-xs font-semibold text-[#059669]">{snapshot.source}</div>
            <p className="mt-1 text-sm leading-relaxed text-[#0B1215]">{snapshot.summary}</p>
          </div>
        </div>
      </div>

      <div className="relative min-h-[260px] bg-[#101C1F] lg:col-span-7 lg:min-h-[420px]">
        <img
          src={layerSrc("s4-scene.webp")}
          srcSet={layerSrcSet("s4-scene.webp")}
          sizes="(min-width: 1024px) 58vw, 100vw"
          alt="Walnut archival flat-file drawers inside sunlit studio"
          loading="eager"
          className="h-full w-full object-cover object-center"
        />
      </div>
    </div>
  );
}

export function EditorialCapabilities(): React.JSX.Element {
  return (
    <section
      id="capabilities"
      className="mx-auto max-w-7xl space-y-8 px-4 py-20 sm:px-6 md:space-y-10 md:py-28 lg:px-8"
    >
      <VillaWindowLiveSpread />
      <RefinementAndLocaleBento />
      <ArchivalVaultSpread />
    </section>
  );
}
