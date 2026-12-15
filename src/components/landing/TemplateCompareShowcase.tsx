"use client";

import type React from "react";
import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import { useIsMobile } from "@/hooks/use-mobile";
import type { TemplateEntry } from "@/lib/templates/registry";
import type { Resume } from "@/types/resume";
import {
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";
import { ShowcaseBackdrop } from "./ShowcaseBackdrop";
import { PhoneSheetSelectors, ProofingToolbar, TemplateRailColumn } from "./TemplateCompareControls";
import { TemplateModeTransition } from "./TemplateModeTransition";
import { TemplateScrubberStage } from "./TemplateScrubberStage";
import {
  useShowcaseWorkbenchState,
  type ShowcaseViewMode as ViewMode,
} from "./useTemplateShowcaseScroll";
import {
  buildPersonaResume,
  getLandingTemplateEntries,
  TemplateSpecimenGallery,
} from "./TemplateSpecimenGallery";

function ShowcaseControlsHeader({
  mode,
  onSelectMode,
}: {
  mode: ViewMode;
  onSelectMode: (mode: ViewMode) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#F7F6F2] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          {t.rich("heading", {
            accent: (chunks) => <span className="text-[#D8E5DE] max-md:block">{chunks}</span>,
          })}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#E5E3DB]/85 max-md:text-[#E5E3DB]">
          {t("subtitle")}
        </p>
      </div>

      <div
        className="relative inline-grid grid-cols-2 self-start rounded-xl border border-white/20 bg-[#0B1215]/60 p-1 backdrop-blur-md lg:self-end"
        role="tablist"
        aria-label={t("viewModeAria")}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-1 start-1 w-[calc(50%-4px)] rounded-lg bg-[#F7F6F2] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            mode === "gallery" ? "translate-x-full rtl:-translate-x-full" : "translate-x-0"
          }`}
        />
        <button
          type="button"
          role="tab"
          aria-selected={mode === "compare"}
          onClick={() => { onSelectMode("compare"); }}
          className={`relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
            mode === "compare" ? "text-[#0B1215]" : "text-[#E5E3DB] hover:text-[#F7F6F2]"
          }`}
        >
          {t("tabCompare")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "gallery"}
          onClick={() => { onSelectMode("gallery"); }}
          className={`relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
            mode === "gallery" ? "text-[#0B1215]" : "text-[#E5E3DB] hover:text-[#F7F6F2]"
          }`}
        >
          {t("tabGallery")}
        </button>
      </div>
    </div>
  );
}

function GalleryPersonaStrip({
  personaId,
  onSelectPersona,
}: {
  personaId: ShowcasePersonaPreset["id"];
  onSelectPersona: (id: ShowcasePersonaPreset["id"]) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const tHero = useTranslations("landing.hero.personas");

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#101C1F]/80 px-4 py-3 backdrop-blur-sm max-md:hidden">
      <span className="text-xs font-medium text-[#E5E3DB]/80">
        {t("galleryPersonaLabel")}
      </span>
      <div className="inline-flex flex-wrap gap-1.5" role="tablist" aria-label={t("personaTabAria")}>
        {SHOWCASE_PERSONAS.map((persona) => {
          const active = personaId === persona.id;
          return (
            <button
              key={persona.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { onSelectPersona(persona.id); }}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#F7F6F2] text-[#0B1215]"
                  : "text-[#E5E3DB]/80 hover:bg-white/10 hover:text-[#F7F6F2]"
              }`}
            >
              {tHero(persona.id)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function resolveTemplateDisplayMeta(
  entries: [string, TemplateEntry][],
  id: string,
  fallbackAccent: string,
): { name: string; accent: string } {
  const matched = entries.find(([key]) => key === id)?.[1];
  return {
    name: matched ? matched.name : id,
    accent: matched ? matched.config.colors.name : fallbackAccent,
  };
}

interface ProofingTableProps {
  entries: [string, TemplateEntry][];
  leftTemplate: string;
  rightTemplate: string;
  leftResume: Resume;
  rightResume: Resume;
  splitPercent: number;
  showGuides: boolean;
  leftRailRef: React.RefObject<HTMLDivElement | null>;
  rightRailRef: React.RefObject<HTMLDivElement | null>;
  cornerTicksRef: React.RefObject<HTMLDivElement | null>;
  onSelectLeft: (next: string) => void;
  onSelectRight: (next: string) => void;
  onChangeSplit: (next: number) => void;
}

function ProofingTableGrid({
  entries,
  leftTemplate,
  rightTemplate,
  leftResume,
  rightResume,
  splitPercent,
  showGuides,
  leftRailRef,
  rightRailRef,
  cornerTicksRef,
  onSelectLeft,
  onSelectRight,
  onChangeSplit,
}: ProofingTableProps): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const tTpl = useTranslations("templates.names");
  const leftMeta = resolveTemplateDisplayMeta(entries, leftTemplate, "#2563EB");
  const rightMeta = resolveTemplateDisplayMeta(entries, rightTemplate, "#0B1215");

  return (
    <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-12">
      <PhoneSheetSelectors
        entries={entries}
        leftTemplate={leftTemplate}
        rightTemplate={rightTemplate}
        onSelectLeft={onSelectLeft}
        onSelectRight={onSelectRight}
      />
      <div className="border-b border-[#E5E3DB] max-md:hidden lg:col-span-3 lg:border-e lg:border-b-0">
        <div ref={leftRailRef} className="h-full">
          <TemplateRailColumn sideLabel={t("leftSheet")} entries={entries} selectedId={leftTemplate} onSelect={onSelectLeft} />
        </div>
      </div>

      <div className="lg:col-span-6">
        <TemplateScrubberStage
          leftName={tTpl(leftTemplate)}
          rightName={tTpl(rightTemplate)}
          leftAccent={leftMeta.accent}
          rightAccent={rightMeta.accent}
          leftResume={leftResume}
          rightResume={rightResume}
          splitPercent={splitPercent}
          showGuides={showGuides}
          cornerTicksRef={cornerTicksRef}
          onChangeSplit={onChangeSplit}
        />
      </div>

      <div className="border-t border-[#E5E3DB] max-md:hidden lg:col-span-3 lg:border-t-0 lg:border-s">
        <div ref={rightRailRef} className="h-full">
          <TemplateRailColumn sideLabel={t("rightSheet")} entries={entries} selectedId={rightTemplate} onSelect={onSelectRight} />
        </div>
      </div>
    </div>
  );
}

interface CompareStageCardProps extends ProofingTableProps {
  personaId: ShowcasePersonaPreset["id"];
  stageCardRef: React.RefObject<HTMLDivElement | null>;
  onSelectPersona: (id: ShowcasePersonaPreset["id"]) => void;
  onSelectPair: (nextLeft: string, nextRight: string) => void;
  onSwapSides: () => void;
  onToggleGuides: () => void;
}

function CompareStageCard({
  personaId,
  stageCardRef,
  onSelectPersona,
  onSelectPair,
  onSwapSides,
  onToggleGuides,
  ...tableProps
}: CompareStageCardProps): React.JSX.Element {
  return (
    <div
      ref={stageCardRef}
      className="overflow-hidden rounded-2xl bg-white text-[#0B1215] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.65)] ring-1 ring-white/15"
    >
      <ProofingToolbar
        personaId={personaId}
        leftTemplate={tableProps.leftTemplate}
        rightTemplate={tableProps.rightTemplate}
        showGuides={tableProps.showGuides}
        onSelectPersona={onSelectPersona}
        onSelectPair={onSelectPair}
        onSwapSides={onSwapSides}
        onToggleGuides={onToggleGuides}
      />
      <ProofingTableGrid {...tableProps} />
    </div>
  );
}

export function TemplateCompareShowcase(): React.JSX.Element {
  const tHero = useTranslations("landing.hero.sections");
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageCardRef = useRef<HTMLDivElement | null>(null);
  const leftRailRef = useRef<HTMLDivElement | null>(null);
  const rightRailRef = useRef<HTMLDivElement | null>(null);
  const cornerTicksRef = useRef<HTMLDivElement | null>(null);
  const s = useShowcaseWorkbenchState({ sectionRef, stageCardRef, leftRailRef, rightRailRef, cornerTicksRef });
  const entries = useMemo(() => getLandingTemplateEntries(), []);
  const isPhone = useIsMobile();
  const personaId: ShowcasePersonaPreset["id"] = isPhone ? "architect" : s.personaId;
  const activePersona = SHOWCASE_PERSONAS.find((p) => p.id === personaId) ?? SHOWCASE_PERSONAS[0];
  const sectionLabels = useMemo(
    () => ({
      experience: tHero("experience"),
      skills: tHero("skills"),
      coreCraft: tHero("coreCraft"),
      leadership: tHero("leadership"),
      education: tHero("education"),
    }),
    [tHero],
  );
  const leftResume = useMemo(
    () => (activePersona ? buildPersonaResume(activePersona, s.leftTemplate, sectionLabels) : null),
    [activePersona, s.leftTemplate, sectionLabels],
  );
  const rightResume = useMemo(
    () => (activePersona ? buildPersonaResume(activePersona, s.rightTemplate, sectionLabels) : null),
    [activePersona, s.rightTemplate, sectionLabels],
  );

  if (!activePersona || !leftResume || !rightResume) return <></>;

  return (
    <section
      ref={sectionRef}
      id="templates"
      className="relative overflow-x-clip bg-[#0B1215] pt-16 pb-20 text-[#F7F6F2] md:pt-20 md:pb-24"
    >
      <ShowcaseBackdrop galleryActive={s.selectedMode === "gallery"} />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ShowcaseControlsHeader mode={s.selectedMode} onSelectMode={s.handleModeChange} />
        <div className="relative mt-8 min-h-[540px]">
          <TemplateModeTransition
            active={s.sweep.active}
            direction={s.sweep.direction}
            runId={s.sweep.runId}
            onMidpointSwap={() => { s.setRenderedMode(s.sweep.targetMode); }}
            onComplete={() => {
              s.setRenderedMode(s.sweep.targetMode);
              s.setSweep((prev) => ({ ...prev, active: false }));
            }}
          />
          {s.renderedMode === "compare" ? (
            <CompareStageCard
              entries={entries}
              personaId={personaId}
              leftTemplate={s.leftTemplate}
              rightTemplate={s.rightTemplate}
              leftResume={leftResume}
              rightResume={rightResume}
              splitPercent={s.splitPercent}
              showGuides={s.showGuides}
              stageCardRef={stageCardRef}
              leftRailRef={leftRailRef}
              rightRailRef={rightRailRef}
              cornerTicksRef={cornerTicksRef}
              onSelectPersona={s.onSelectPersona}
              onSelectPair={s.onSelectPair}
              onSwapSides={s.onSwapSides}
              onToggleGuides={s.onToggleGuides}
              onSelectLeft={s.onSelectLeft}
              onSelectRight={s.onSelectRight}
              onChangeSplit={s.onChangeSplit}
            />
          ) : (
            <div>
              <GalleryPersonaStrip personaId={personaId} onSelectPersona={s.onSelectPersona} />
              <TemplateSpecimenGallery persona={activePersona} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
