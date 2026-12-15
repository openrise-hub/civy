"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Check, Copy, Pause, Play, Type } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { CivyMonogram } from "@/components/brand/CivyLogo";
import { useIsMobile } from "@/hooks/use-mobile";
import { buildShowcaseResume, PHONE_SHOWCASE_TEMPLATE_IDS } from "./demo-resume-data";
import { layerSrc, layerSrcSet } from "./layer-src";
import { ScaledRealResume } from "./ScaledRealResume";
import { StudioEditorControls } from "./StudioEditorControls";
import { useLiveDemoLoop } from "./useLiveDemoLoop";
import { useParallaxTrack } from "./useParallaxScene";

type OutputMode = "pdf" | "web";

function StudioTopBar({
  fullName,
  statusText,
  autoPlay,
  outputMode,
  onToggleAuto,
  onChangeOutputMode,
}: {
  fullName: string;
  statusText: string;
  autoPlay: boolean;
  outputMode: OutputMode;
  onToggleAuto: () => void;
  onChangeOutputMode: (mode: OutputMode) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.hero");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DB] bg-[#F7F6F2] px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <CivyMonogram mode="paper" className="h-4 w-auto shrink-0" decorative />
        <span className="truncate text-sm font-semibold text-[#0B1215]">
          {fullName.trim() || "Clara Lindqvist"}
        </span>
        <span className="hidden text-xs font-medium text-[#059669] sm:inline">
          {statusText}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="relative grid grid-cols-2 rounded-lg bg-[#EDEAE1] p-0.5"
          role="tablist"
          aria-label={t("outputFormatAria")}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0.5 start-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              outputMode === "web" ? "translate-x-full rtl:-translate-x-full" : "translate-x-0"
            }`}
          />
          <button
            type="button"
            role="tab"
            aria-selected={outputMode === "pdf"}
            onClick={() => { onChangeOutputMode("pdf"); }}
            className={`relative z-10 rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors sm:px-3 ${
              outputMode === "pdf" ? "text-[#0B1215]" : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            {t("tabPdf")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={outputMode === "web"}
            onClick={() => { onChangeOutputMode("web"); }}
            className={`relative z-10 rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors sm:px-3 ${
              outputMode === "web" ? "text-[#0B1215]" : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            {t("tabWeb")}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleAuto}
          aria-label={autoPlay ? t("pauseDemoAria") : t("playDemoAria")}
          className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DB] bg-white px-2.5 py-1 text-[13px] font-medium text-[#38474E] hover:text-[#0B1215] max-md:hidden"
        >
          {autoPlay ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
          <span className="hidden sm:inline">{autoPlay ? t("pause") : t("auto")}</span>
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
  const t = useTranslations("landing.hero");
  const [inspectText, setInspectText] = useState(false);

  return (
    <div className="civy-desk-surface relative flex h-[430px] flex-col overflow-hidden sm:h-[500px] lg:h-[540px]">
      <div className="civy-url-drawer shrink-0" data-open={outputMode === "web"}>
        <div className="civy-url-drawer-inner">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DB] bg-white px-4 py-2.5 sm:px-6">
            <span dir="ltr" className="truncate text-[13px] font-medium text-[#38474E]">
              civy.live/p/clara-lindqvist
            </span>
            <button
              type="button"
              onClick={onCopyUrl}
              className="civy-press inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#059669] hover:text-[#047857]"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copied ? t("copied") : t("copyLink")}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="civy-reader-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-5 max-md:touch-pan-y max-md:overflow-hidden sm:px-7 sm:pt-7">
        <div className="mx-auto max-w-[440px] pb-12">
          <div
            className={`overflow-hidden bg-white shadow-[0_20px_50px_-18px_rgba(11,18,21,0.28)] ring-1 ring-black/8 ${
              inspectText ? "civy-xray-sheet" : ""
            }`}
          >
            <ScaledRealResume
              resume={liveResume}
              activeSectionId={activeSectionId}
              cropRatio={1}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-pressed={inspectText}
        onClick={() => { setInspectText((prev) => !prev); }}
        className={`civy-press absolute end-3 bottom-3 z-20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-sm transition-colors ${
          inspectText
            ? "border-[#059669] bg-[#059669] text-[#F7F6F2]"
            : "border-[#D8D3C6] bg-white/95 text-[#38474E] hover:border-[#0B1215] hover:text-[#0B1215]"
        }`}
      >
        <Type className="size-3" aria-hidden="true" />
        <span>{inspectText ? t("xrayActive") : t("xrayIdle")}</span>
      </button>
    </div>
  );
}

function HeroHeadlineBlock(): React.JSX.Element {
  const t = useTranslations("landing.hero");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
      <div className="lg:col-span-7">
        <h1
          className="text-[2.65rem] font-extrabold leading-[0.97] tracking-[-0.045em] text-[#F7F6F2] drop-shadow-[0_2px_18px_rgba(11,18,21,0.35)] sm:text-6xl lg:text-[4.55rem]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          <span className="civy-line-mask">
            <span className="civy-line-rise civy-line-delay-1">{t("headlineLine1")}</span>
          </span>
          <span className="civy-line-mask">
            <span className="civy-line-rise civy-line-delay-2 text-[#D8E5DE]">{t("headlineLine2")}</span>
          </span>
        </h1>
      </div>

      <div className="civy-hero-enter civy-stagger-2 space-y-5 lg:col-span-5">
        <p className="text-base leading-relaxed text-[#E5E3DB] drop-shadow-[0_2px_18px_rgba(11,18,21,0.35)] sm:text-lg">
          {t("subtitle")}
        </p>

        <div className="flex flex-wrap items-center gap-5">
          <StudioTransitionLink
            href="/dashboard"
            className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#F7F6F2] px-6 py-3 text-sm font-semibold text-[#0B1215] shadow-md transition-colors hover:bg-[#059669] hover:text-[#F7F6F2]"
          >
            <span>{t("ctaCreate")}</span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </StudioTransitionLink>
          <a
            href="#templates"
            className="text-sm font-medium text-[#F7F6F2]/90 underline-offset-4 hover:text-[#F7F6F2] hover:underline"
          >
            {t("ctaCompare")}
          </a>
        </div>
      </div>
    </div>
  );
}

function useHeroSectionLabels(t: ReturnType<typeof useTranslations>) {
  return useMemo(
    () => ({
      experience: t("sections.experience"),
      skills: t("sections.skills"),
      coreCraft: t("sections.coreCraft"),
      leadership: t("sections.leadership"),
      education: t("sections.education"),
    }),
    [t],
  );
}

export function HeroWorkbench(): React.JSX.Element {
  const t = useTranslations("landing.hero");
  const isPhone = useIsMobile();
  const { state, autoPlay, setAutoPlay, updateField } = useLiveDemoLoop(
    true,
    isPhone ? PHONE_SHOWCASE_TEMPLATE_IDS : null,
  );
  const [outputMode, setOutputMode] = useState<OutputMode>("pdf");
  const [copied, setCopied] = useState(false);
  const { containerRef, mediaRef } = useParallaxTrack<HTMLElement, HTMLImageElement>(24, 1.06);

  const sectionLabels = useHeroSectionLabels(t);

  const liveResume = useMemo(
    () =>
      buildShowcaseResume({
        fullName: state.fullName,
        jobTitle: state.jobTitle,
        experienceBullet: state.experienceBullet,
        template: state.template,
        reversedSections: state.reversedSections,
        labels: sectionLabels,
      }),
    [
      state.fullName,
      state.jobTitle,
      state.experienceBullet,
      state.template,
      state.reversedSections,
      sectionLabels,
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
    <section
      id="workbench"
      ref={containerRef}
      className="relative overflow-hidden bg-[#0B1215] pb-14 pt-24 sm:pt-32 md:pb-24"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          ref={mediaRef}
          src={layerSrc("s1-scene.webp")}
          srcSet={layerSrcSet("s1-scene.webp")}
          sizes="100vw"
          alt=""
          loading="eager"
          className="h-full w-full object-cover object-[76%_center] sm:object-center"
        />
        <div className="civy-hero-scrim absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <HeroHeadlineBlock />

        <div
          className="civy-hero-enter civy-stagger-3 mt-10 overflow-hidden rounded-2xl bg-white shadow-[0_32px_84px_-28px_rgba(11,18,21,0.45)] ring-1 ring-white/15 sm:mt-12"
        >
          <StudioTopBar
            fullName={state.fullName}
            statusText={t(`status.${state.statusKey}`)}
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
