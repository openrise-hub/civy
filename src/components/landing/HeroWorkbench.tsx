"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, Pause, Play } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { CivyMonogram } from "@/components/brand/CivyLogo";
import { buildShowcaseResume } from "./demo-resume-data";
import { layerSrc, layerSrcSet } from "./layer-src";
import { ScaledRealResume } from "./ScaledRealResume";
import { StudioEditorControls } from "./StudioEditorControls";
import { useLiveDemoLoop } from "./useLiveDemoLoop";

type OutputMode = "pdf" | "web";

function StudioTopBar({
  fullName,
  autoPlay,
  outputMode,
  onToggleAuto,
  onChangeOutputMode,
}: {
  fullName: string;
  autoPlay: boolean;
  outputMode: OutputMode;
  onToggleAuto: () => void;
  onChangeOutputMode: (mode: OutputMode) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DB] bg-[#F7F6F2] px-5 py-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <CivyMonogram mode="paper" className="h-4 w-auto shrink-0" decorative />
        <span className="truncate text-sm font-semibold text-[#0B1215]">
          {fullName.trim() || "Clara Lindqvist"}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          className="inline-flex rounded-lg bg-[#EDEAE1] p-0.5"
          role="tablist"
          aria-label="Output format"
        >
          <button
            type="button"
            role="tab"
            aria-selected={outputMode === "pdf"}
            onClick={() => { onChangeOutputMode("pdf"); }}
            className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${
              outputMode === "pdf"
                ? "bg-white text-[#0B1215] shadow-xs"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            Print PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={outputMode === "web"}
            onClick={() => { onChangeOutputMode("web"); }}
            className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${
              outputMode === "web"
                ? "bg-white text-[#0B1215] shadow-xs"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            Web link
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleAuto}
          aria-label={autoPlay ? "Pause live demo" : "Play live demo"}
          className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DB] bg-white px-2.5 py-1 text-[13px] font-medium text-[#38474E] hover:text-[#0B1215]"
        >
          {autoPlay ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">{autoPlay ? "Pause" : "Auto"}</span>
        </button>
      </div>
    </div>
  );
}

function OutputCanvasPane({
  outputMode,
  liveResume,
  activeSectionId,
  copied,
  onCopyUrl,
}: {
  outputMode: OutputMode;
  liveResume: ReturnType<typeof buildShowcaseResume>;
  activeSectionId: string | null;
  copied: boolean;
  onCopyUrl: () => void;
}): React.JSX.Element {
  return (
    <div className="civy-desk-surface p-5 sm:p-8">
      <div className="mx-auto max-w-[440px]">
        {outputMode === "web" ? (
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DB] bg-white px-3.5 py-2">
            <span className="truncate text-[13px] font-medium text-[#38474E]">
              civy.live/p/clara-lindqvist
            </span>
            <button
              type="button"
              onClick={onCopyUrl}
              className="civy-press inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#059669] hover:text-[#047857]"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copied ? "Copied" : "Copy link"}</span>
            </button>
          </div>
        ) : null}

        <div className="overflow-hidden shadow-[0_22px_54px_-20px_rgba(11,18,21,0.28)] ring-1 ring-black/8">
          <ScaledRealResume
            resume={liveResume}
            activeSectionId={activeSectionId}
            cropRatio={0.76}
          />
        </div>
      </div>
    </div>
  );
}

function HeroHeadlineBlock(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-4xl text-center">
      <h1
        className="text-4xl font-extrabold tracking-[-0.04em] text-[#F7F6F2] sm:text-6xl lg:text-[4.65rem] lg:leading-[0.98]"
        style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
      >
        Build your resume once. Share it everywhere.
      </h1>

      <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#E5E3DB] sm:text-lg">
        Write in structured blocks, switch layouts without reformatting, share a permanent web
        link, and export clean PDFs across nine languages.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
        <StudioTransitionLink
          href="/dashboard"
          className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#F7F6F2] px-6 py-3 text-sm font-semibold text-[#0B1215] shadow-md transition-colors hover:bg-[#059669] hover:text-[#F7F6F2]"
        >
          <span>Create your resume</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </StudioTransitionLink>
        <a
          href="#templates"
          className="text-sm font-medium text-[#F7F6F2]/90 underline-offset-4 hover:text-[#F7F6F2] hover:underline"
        >
          Compare templates
        </a>
      </div>
    </div>
  );
}

export function HeroWorkbench(): React.JSX.Element {
  const { state, autoPlay, setAutoPlay, updateField } = useLiveDemoLoop(true);
  const [outputMode, setOutputMode] = useState<OutputMode>("pdf");
  const [copied, setCopied] = useState(false);

  const liveResume = useMemo(
    () =>
      buildShowcaseResume({
        fullName: state.fullName,
        jobTitle: state.jobTitle,
        experienceBullet: state.experienceBullet,
        template: state.template,
        reversedSections: state.reversedSections,
      }),
    [
      state.fullName,
      state.jobTitle,
      state.experienceBullet,
      state.template,
      state.reversedSections,
    ],
  );

  const handleCopyUrl = (): void => {
    if (typeof navigator !== "undefined") {
      void navigator.clipboard.writeText("https://civy.live/p/clara-lindqvist");
    }
    setCopied(true);
    window.setTimeout(() => { setCopied(false); }, 1800);
  };

  return (
    <section id="workbench" className="relative overflow-hidden pb-14 pt-24 sm:pt-32 md:pb-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[78%]" aria-hidden="true">
        <img
          src={layerSrc("s1-scene.webp")}
          srcSet={layerSrcSet("s1-scene.webp")}
          sizes="100vw"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div className="civy-hero-scrim absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <HeroHeadlineBlock />

        <div className="mt-10 overflow-hidden rounded-2xl bg-white shadow-[0_32px_84px_-28px_rgba(11,18,21,0.34)] ring-1 ring-black/10 sm:mt-12">
          <StudioTopBar
            fullName={state.fullName}
            autoPlay={autoPlay}
            outputMode={outputMode}
            onToggleAuto={() => { setAutoPlay(!autoPlay); }}
            onChangeOutputMode={setOutputMode}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <StudioEditorControls state={state} onUpdate={updateField} />
            </div>
            <div className="lg:col-span-7">
              <OutputCanvasPane
                outputMode={outputMode}
                liveResume={liveResume}
                activeSectionId={state.activeSectionId}
                copied={copied}
                onCopyUrl={handleCopyUrl}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
