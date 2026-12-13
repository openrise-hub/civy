"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, FileText, Globe, Pause, Play } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { CivyMonogram } from "@/components/brand/CivyLogo";
import { buildShowcaseResume } from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";
import { StudioEditorControls } from "./StudioEditorControls";
import { useLiveDemoLoop } from "./useLiveDemoLoop";

type OutputMode = "pdf" | "web";

function HeroCommandHeader(): React.JSX.Element {
  return (
    <div className="mx-auto max-w-4xl text-center">
      <div className="mb-4 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38474E]">
        <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
        <span>01 / Living Resume Workbench</span>
      </div>

      <h1
        className="text-4xl font-extrabold tracking-[-0.04em] text-[#0B1215] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.01]"
        style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
      >
        Typeset your career once.{" "}
        <span className="text-[#059669]">Publish everywhere.</span>
      </h1>

      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#38474E] sm:text-lg">
        Build in structured blocks, switch press-grade templates without reformatting a margin,
        share a permanent live URL, and export ATS-clean PDFs across 9 languages.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <StudioTransitionLink
          href="/dashboard"
          className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#0B1215] px-6 py-3 text-sm font-semibold text-[#F7F6F2] shadow-sm transition-colors hover:bg-[#059669]"
        >
          <span>Build your resume free</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </StudioTransitionLink>
        <a
          href="#templates"
          className="civy-press inline-flex items-center gap-2 rounded-xl border border-[#E5E3DB] bg-white px-5 py-3 text-sm font-semibold text-[#0B1215] transition-colors hover:border-[#0B1215]"
        >
          Compare templates
        </a>
      </div>

      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[#38474E]">
        Free forever starter / Instant PDF &amp; live link / No credit card required
      </p>
    </div>
  );
}

function StudioTopBar({
  statusText,
  autoPlay,
  outputMode,
  onToggleAuto,
  onChangeOutputMode,
}: {
  statusText: string;
  autoPlay: boolean;
  outputMode: OutputMode;
  onToggleAuto: () => void;
  onChangeOutputMode: (mode: OutputMode) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DB] bg-[#F7F6F2] px-4 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <CivyMonogram mode="paper" className="h-4 w-auto shrink-0" decorative />
        <span className="truncate font-mono text-xs font-medium text-[#0B1215]">
          Clara_Lindqvist_CV.pdf
        </span>
        <span className="hidden sm:inline-flex items-center rounded bg-[#059669]/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#047857]">
          {statusText}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="inline-flex rounded-lg border border-[#E5E3DB] bg-[#EDEAE1] p-0.5"
          role="group"
          aria-label="Output mode"
        >
          <button
            type="button"
            onClick={() => { onChangeOutputMode("pdf"); }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              outputMode === "pdf"
                ? "bg-white text-[#0B1215] shadow-xs"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            <FileText className="size-3" aria-hidden="true" />
            <span>Print PDF</span>
          </button>
          <button
            type="button"
            onClick={() => { onChangeOutputMode("web"); }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              outputMode === "web"
                ? "bg-white text-[#0B1215] shadow-xs"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            <Globe className="size-3" aria-hidden="true" />
            <span>Live Link</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleAuto}
          aria-label={autoPlay ? "Pause live demo" : "Play live demo"}
          className="civy-press inline-flex items-center gap-1 rounded-lg border border-[#E5E3DB] bg-white px-2.5 py-1 text-xs font-semibold text-[#38474E] hover:text-[#0B1215]"
        >
          {autoPlay ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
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
    <div className="civy-desk-surface p-4 sm:p-6">
      <div className="civy-crop-frame mx-auto max-w-[440px]">
        {outputMode === "web" ? (
          <div className="flex items-center justify-between gap-2 rounded-t-lg border border-b-0 border-[#E5E3DB] bg-white px-3 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="size-2 rounded-full bg-[#059669] shrink-0" aria-hidden="true" />
              <span className="truncate font-mono text-[11px] text-[#38474E]">
                https://civy.live/p/clara-lindqvist
              </span>
            </div>
            <button
              type="button"
              onClick={onCopyUrl}
              className="civy-press inline-flex items-center gap-1 rounded bg-[#F7F6F2] px-2 py-0.5 text-[11px] font-semibold text-[#0B1215] hover:bg-[#EDEAE1]"
            >
              {copied ? <Check className="size-3 text-[#059669]" /> : <Copy className="size-3" />}
              <span>{copied ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-sm shadow-[0_18px_48px_-18px_rgba(11,18,21,0.28)] ring-1 ring-black/8">
          <ScaledRealResume
            resume={liveResume}
            activeSectionId={activeSectionId}
            cropRatio={0.76}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#38474E]">
          <span>
            {outputMode === "pdf" ? "A4 · 595x842pt · Vector PDF" : "Live HTML Profile · Instant sync"}
          </span>
          <span className="text-[#047857] font-semibold">ATS-readable text</span>
        </div>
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
    <section id="workbench" className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 md:pt-12 lg:px-8 lg:pb-24">
      <HeroCommandHeader />

      <div className="mt-9 overflow-hidden rounded-2xl border border-[#E5E3DB] bg-white shadow-[0_28px_72px_-30px_rgba(11,18,21,0.2)]">
        <StudioTopBar
          statusText={state.statusText}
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
    </section>
  );
}
