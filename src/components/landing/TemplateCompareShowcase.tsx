"use client";

import type React from "react";
import { useMemo, useState } from "react";
import type { TemplateEntry } from "@/lib/templates/registry";
import type { Resume } from "@/types/resume";
import {
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";
import { layerSrc, layerSrcSet } from "./layer-src";
import { ProofingToolbar, TemplateRailColumn } from "./TemplateCompareControls";
import { TemplateScrubberStage } from "./TemplateScrubberStage";
import {
  buildPersonaResume,
  getLandingTemplateEntries,
  TemplateSpecimenGallery,
} from "./TemplateSpecimenGallery";
import { useParallaxTrack } from "./useParallaxScene";
import { useScrollReveal } from "./useScrollReveal";

type ViewMode = "compare" | "gallery";

function ShowcaseControlsHeader({
  mode,
  onSelectMode,
}: {
  mode: ViewMode;
  onSelectMode: (mode: ViewMode) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#F7F6F2] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Same career. Distinct editorial voices.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#E5E3DB]/85">
          Your career data stays structured underneath, so changing templates shifts typography, spacing, and hierarchy instantly without breaking layout rules.
        </p>
      </div>

      <div
        className="relative inline-grid grid-cols-2 self-start rounded-xl border border-white/15 bg-white/5 p-1 lg:self-end"
        role="tablist"
        aria-label="View mode"
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#F7F6F2] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            mode === "gallery" ? "translate-x-full" : "translate-x-0"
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
          Compare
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
          All templates
        </button>
      </div>
    </div>
  );
}

function ShowcaseBackdrop(): React.JSX.Element {
  const { containerRef, mediaRef } = useParallaxTrack<HTMLDivElement, HTMLImageElement>(20, 1.05);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0" aria-hidden="true">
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
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#101C1F]/80 px-4 py-3 backdrop-blur-sm">
      <span className="text-xs font-medium text-[#E5E3DB]/80">
        Sample career rendered across every print sheet
      </span>
      <div className="inline-flex flex-wrap gap-1.5" role="tablist" aria-label="Sample career role">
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
              {persona.label}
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

function ProofingTableGrid({
  entries,
  leftTemplate,
  rightTemplate,
  leftResume,
  rightResume,
  splitPercent,
  showGuides,
  onSelectLeft,
  onSelectRight,
  onChangeSplit,
}: {
  entries: [string, TemplateEntry][];
  leftTemplate: string;
  rightTemplate: string;
  leftResume: Resume;
  rightResume: Resume;
  splitPercent: number;
  showGuides: boolean;
  onSelectLeft: (next: string) => void;
  onSelectRight: (next: string) => void;
  onChangeSplit: (next: number) => void;
}): React.JSX.Element {
  const leftMeta = resolveTemplateDisplayMeta(entries, leftTemplate, "#2563EB");
  const rightMeta = resolveTemplateDisplayMeta(entries, rightTemplate, "#0B1215");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12">
      <div className="border-b border-[#E5E3DB] lg:col-span-3 lg:border-r lg:border-b-0">
        <TemplateRailColumn
          sideLabel="Left sheet"
          entries={entries}
          selectedId={leftTemplate}
          onSelect={onSelectLeft}
        />
      </div>

      <div className="lg:col-span-6">
        <TemplateScrubberStage
          leftName={leftMeta.name}
          rightName={rightMeta.name}
          leftAccent={leftMeta.accent}
          rightAccent={rightMeta.accent}
          leftResume={leftResume}
          rightResume={rightResume}
          splitPercent={splitPercent}
          showGuides={showGuides}
          onChangeSplit={onChangeSplit}
        />
      </div>

      <div className="border-t border-[#E5E3DB] lg:col-span-3 lg:border-t-0 lg:border-l">
        <TemplateRailColumn
          sideLabel="Right sheet"
          entries={entries}
          selectedId={rightTemplate}
          onSelect={onSelectRight}
        />
      </div>
    </div>
  );
}

export function TemplateCompareShowcase(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  const [mode, setMode] = useState<ViewMode>("compare");
  const [personaId, setPersonaId] = useState<ShowcasePersonaPreset["id"]>("architect");
  const [leftTemplate, setLeftTemplate] = useState("modern");
  const [rightTemplate, setRightTemplate] = useState("executive");
  const [splitPercent, setSplitPercent] = useState(50);
  const [showGuides, setShowGuides] = useState(false);

  const entries = useMemo(() => getLandingTemplateEntries(), []);
  const activePersona =
    SHOWCASE_PERSONAS.find((p) => p.id === personaId) ?? SHOWCASE_PERSONAS[0];

  const leftResume = useMemo(
    () => (activePersona ? buildPersonaResume(activePersona, leftTemplate) : null),
    [activePersona, leftTemplate],
  );
  const rightResume = useMemo(
    () => (activePersona ? buildPersonaResume(activePersona, rightTemplate) : null),
    [activePersona, rightTemplate],
  );

  if (!activePersona || !leftResume || !rightResume) return <></>;

  return (
    <section
      id="templates"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal relative overflow-hidden bg-[#0B1215] pt-16 pb-20 text-[#F7F6F2] md:pt-20 md:pb-24"
    >
      <ShowcaseBackdrop />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ShowcaseControlsHeader mode={mode} onSelectMode={setMode} />

        <div key={mode} className="civy-stage-swap mt-8">
          {mode === "compare" ? (
            <div className="overflow-hidden rounded-2xl bg-white text-[#0B1215] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
              <ProofingToolbar
                personaId={personaId}
                leftTemplate={leftTemplate}
                rightTemplate={rightTemplate}
                showGuides={showGuides}
                onSelectPersona={setPersonaId}
                onSelectPair={(nextLeft, nextRight) => {
                  setLeftTemplate(nextLeft);
                  setRightTemplate(nextRight);
                }}
                onSwapSides={() => {
                  setLeftTemplate(rightTemplate);
                  setRightTemplate(leftTemplate);
                }}
                onToggleGuides={() => { setShowGuides((prev) => !prev); }}
              />
              <ProofingTableGrid
                entries={entries}
                leftTemplate={leftTemplate}
                rightTemplate={rightTemplate}
                leftResume={leftResume}
                rightResume={rightResume}
                splitPercent={splitPercent}
                showGuides={showGuides}
                onSelectLeft={setLeftTemplate}
                onSelectRight={setRightTemplate}
                onChangeSplit={setSplitPercent}
              />
            </div>
          ) : (
            <div>
              <GalleryPersonaStrip personaId={personaId} onSelectPersona={setPersonaId} />
              <TemplateSpecimenGallery persona={activePersona} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
