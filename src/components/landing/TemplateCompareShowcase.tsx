"use client";

import type React from "react";
import { useMemo, useRef, useState } from "react";
import { ArrowLeftRight, GripVertical, Layers } from "lucide-react";
import { templateRegistry } from "@/lib/templates/registry";
import {
  type buildShowcaseResume,
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";
import { clampScrubPercent, computePointerPercent } from "./template-scrubber";
import { buildPersonaResume, TemplateSpecimenGallery } from "./TemplateSpecimenGallery";
import { useScrollReveal } from "./useScrollReveal";

type ViewMode = "compare" | "gallery";

const COMPARE_TEMPLATE_IDS = [
  "modern",
  "classic",
  "minimal",
  "executive",
  "creative",
  "dark",
] as const;

function TemplateSelectorRow({
  sideLabel,
  selectedId,
  onSelect,
}: {
  sideLabel: string;
  selectedId: string;
  onSelect: (id: string) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#38474E]">
        {sideLabel}:
      </span>
      {COMPARE_TEMPLATE_IDS.map((id) => {
        const entry = templateRegistry[id];
        const label = entry?.name ?? id;
        const active = selectedId === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => { onSelect(id); }}
            className={`civy-press rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
              active
                ? "border-[#0B1215] bg-[#0B1215] text-[#F7F6F2]"
                : "border-[#E5E3DB] bg-white text-[#38474E] hover:border-[#0B1215] hover:text-[#0B1215]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function ScrubberStageBox({
  leftResume,
  rightResume,
  splitPercent,
  onChangeSplit,
}: {
  leftResume: ReturnType<typeof buildShowcaseResume>;
  rightResume: ReturnType<typeof buildShowcaseResume>;
  splitPercent: number;
  onChangeSplit: (next: number) => void;
}): React.JSX.Element {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number): void => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onChangeSplit(computePointerPercent(clientX, rect.left, rect.width));
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => { if (draggingRef.current) updateFromClientX(e.clientX); }}
      onPointerUp={() => { draggingRef.current = false; }}
      onPointerCancel={() => { draggingRef.current = false; }}
      role="slider"
      aria-label="Compare left and right resume templates"
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={splitPercent}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          onChangeSplit(clampScrubPercent(splitPercent - 4));
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          onChangeSplit(clampScrubPercent(splitPercent + 4));
        }
      }}
      className="relative select-none touch-none overflow-hidden rounded-sm shadow-[0_24px_60px_-20px_rgba(11,18,21,0.3)] ring-1 ring-black/10 cursor-ew-resize"
    >
      <div aria-hidden="true">
        <ScaledRealResume resume={rightResume} cropRatio={0.82} />
      </div>

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${String(100 - splitPercent)}% 0 0)` }}
      >
        <ScaledRealResume resume={leftResume} cropRatio={0.82} />
      </div>

      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#059669]"
        style={{ left: `${String(splitPercent)}%` }}
      >
        <div className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#059669] bg-[#0B1215] text-[#F7F6F2] shadow-lg">
          <GripVertical className="size-4" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function SplitSheetScrubber({
  persona,
  leftTemplate,
  rightTemplate,
  splitPercent,
  onChangeSplit,
}: {
  persona: ShowcasePersonaPreset;
  leftTemplate: string;
  rightTemplate: string;
  splitPercent: number;
  onChangeSplit: (next: number) => void;
}): React.JSX.Element {
  const leftResume = useMemo(
    () => buildPersonaResume(persona, leftTemplate),
    [persona, leftTemplate],
  );
  const rightResume = useMemo(
    () => buildPersonaResume(persona, rightTemplate),
    [persona, rightTemplate],
  );
  const leftEntry = templateRegistry[leftTemplate];
  const rightEntry = templateRegistry[rightTemplate];

  return (
    <div className="civy-desk-surface rounded-2xl border border-[#E5E3DB] p-4 sm:p-8">
      <div className="mx-auto max-w-[540px]">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[#0B1215] shadow-xs ring-1 ring-[#E5E3DB]">
            <span>Left:</span>
            <span className="text-[#059669]">{leftEntry?.name ?? leftTemplate}</span>
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#38474E]">
            Drag handle to compare ({splitPercent}%)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1215] px-2.5 py-1 text-[#F7F6F2] shadow-xs">
            <span>Right:</span>
            <span className="text-[#34D399]">{rightEntry?.name ?? rightTemplate}</span>
          </span>
        </div>

        <ScrubberStageBox
          leftResume={leftResume}
          rightResume={rightResume}
          splitPercent={splitPercent}
          onChangeSplit={onChangeSplit}
        />
      </div>
    </div>
  );
}

function ShowcaseControlsHeader({
  personaId,
  mode,
  onSelectPersona,
  onSelectMode,
}: {
  personaId: ShowcasePersonaPreset["id"];
  mode: ViewMode;
  onSelectPersona: (id: ShowcasePersonaPreset["id"]) => void;
  onSelectMode: (mode: ViewMode) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38474E]">
          <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
          <span>02 / Architectural Templates</span>
        </div>
        <h2
          className="text-3xl font-extrabold tracking-[-0.03em] text-[#0B1215] sm:text-4xl lg:text-[2.75rem]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          One career record.{" "}
          <span className="text-[#059669]">Every typographic standard.</span>
        </h2>
        <p className="mt-3 text-base text-[#38474E]">
          Switch roles or drag the live divider across the same resume. Every template reflows cleanly with zero manual spacing hacks.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-[#E5E3DB] bg-white p-1" role="group" aria-label="Sample career role">
          {SHOWCASE_PERSONAS.map((persona) => (
            <button
              key={persona.id}
              type="button"
              onClick={() => { onSelectPersona(persona.id); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                personaId === persona.id
                  ? "bg-[#059669] text-[#F7F6F2]"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              {persona.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-[#E5E3DB] bg-white p-1" role="group" aria-label="Template view mode">
          <button
            type="button"
            onClick={() => { onSelectMode("compare"); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "compare"
                ? "bg-[#0B1215] text-[#F7F6F2]"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => { onSelectMode("gallery"); }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === "gallery"
                ? "bg-[#0B1215] text-[#F7F6F2]"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            <Layers className="size-3.5" aria-hidden="true" />
            <span>All Templates</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function TemplateCompareShowcase(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  const [mode, setMode] = useState<ViewMode>("compare");
  const [personaId, setPersonaId] = useState<ShowcasePersonaPreset["id"]>("architect");
  const [leftTemplate, setLeftTemplate] = useState("modern");
  const [rightTemplate, setRightTemplate] = useState("dark");
  const [splitPercent, setSplitPercent] = useState(52);

  const activePersona =
    SHOWCASE_PERSONAS.find((p) => p.id === personaId) ?? SHOWCASE_PERSONAS[0];

  if (!activePersona) return <></>;

  return (
    <section
      id="templates"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8"
    >
      <ShowcaseControlsHeader
        personaId={personaId}
        mode={mode}
        onSelectPersona={setPersonaId}
        onSelectMode={setMode}
      />

      {mode === "compare" ? (
        <div className="mt-8 space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-[#E5E3DB] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
            <TemplateSelectorRow sideLabel="Left" selectedId={leftTemplate} onSelect={setLeftTemplate} />
            <TemplateSelectorRow sideLabel="Right" selectedId={rightTemplate} onSelect={setRightTemplate} />
          </div>
          <SplitSheetScrubber
            persona={activePersona}
            leftTemplate={leftTemplate}
            rightTemplate={rightTemplate}
            splitPercent={splitPercent}
            onChangeSplit={setSplitPercent}
          />
        </div>
      ) : (
        <div className="mt-8">
          <TemplateSpecimenGallery persona={activePersona} />
        </div>
      )}
    </section>
  );
}
