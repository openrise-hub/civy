"use client";

import type React from "react";
import { useMemo, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { templateRegistry } from "@/lib/templates/registry";
import {
  type buildShowcaseResume,
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";
import { layerSrc, layerSrcSet } from "./layer-src";
import { ScaledRealResume } from "./ScaledRealResume";
import { clampScrubPercent, computePointerPercent } from "./template-scrubber";
import { buildPersonaResume, TemplateSpecimenGallery } from "./TemplateSpecimenGallery";
import { useScrollReveal } from "./useScrollReveal";

type ViewMode = "compare" | "gallery";

function TemplateSideSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
}): React.JSX.Element {
  const entries = useMemo(() => Object.entries(templateRegistry), []);

  return (
    <label htmlFor={id} className="inline-flex items-center gap-2 text-sm font-medium text-[#F7F6F2]">
      <span className="text-[#E5E3DB]">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => { onChange(e.target.value); }}
        className="rounded-lg border border-[#F7F6F2]/25 bg-[#0B1215]/75 px-3 py-1.5 text-sm font-semibold text-[#F7F6F2] outline-none backdrop-blur-sm focus:border-[#059669]"
      >
        {entries.map(([key, entry]) => (
          <option key={key} value={key} className="bg-[#0B1215] text-[#F7F6F2]">
            {entry.name}
          </option>
        ))}
      </select>
    </label>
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
      className="relative select-none touch-none overflow-hidden shadow-[0_28px_72px_-20px_rgba(11,18,21,0.45)] ring-1 ring-black/15 cursor-ew-resize"
    >
      <div aria-hidden="true">
        <ScaledRealResume resume={rightResume} cropRatio={0.8} />
      </div>

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${String(100 - splitPercent)}% 0 0)` }}
      >
        <ScaledRealResume resume={leftResume} cropRatio={0.8} />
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
  onSelectLeft,
  onSelectRight,
  onChangeSplit,
}: {
  persona: ShowcasePersonaPreset;
  leftTemplate: string;
  rightTemplate: string;
  splitPercent: number;
  onSelectLeft: (next: string) => void;
  onSelectRight: (next: string) => void;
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

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E5E3DB]">
      <img
        src={layerSrc("s2-scene.webp")}
        srcSet={layerSrcSet("s2-scene.webp")}
        sizes="(min-width: 1280px) 1280px, 100vw"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="civy-compare-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-[540px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <TemplateSideSelect
              id="compare-left-template"
              label="Left"
              value={leftTemplate}
              onChange={onSelectLeft}
            />
            <TemplateSideSelect
              id="compare-right-template"
              label="Right"
              value={rightTemplate}
              onChange={onSelectRight}
            />
          </div>

          <ScrubberStageBox
            leftResume={leftResume}
            rightResume={rightResume}
            splitPercent={splitPercent}
            onChangeSplit={onChangeSplit}
          />
        </div>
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
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Same career. Completely different presence.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#38474E]">
          Your content stays structured underneath, so switching layouts never breaks spacing. Drag across the sheet to compare templates live.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-5 border-b border-[#E5E3DB]" role="tablist" aria-label="Sample career role">
          {SHOWCASE_PERSONAS.map((persona) => {
            const active = personaId === persona.id;
            return (
              <button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { onSelectPersona(persona.id); }}
                className={`-mb-px border-b-2 pb-2 text-sm font-semibold transition-colors ${
                  active
                    ? "border-[#0B1215] text-[#0B1215]"
                    : "border-transparent text-[#38474E] hover:text-[#0B1215]"
                }`}
              >
                {persona.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-[#E5E3DB] bg-white p-1" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "compare"}
            onClick={() => { onSelectMode("compare"); }}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              mode === "compare"
                ? "bg-[#0B1215] text-[#F7F6F2]"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            Compare
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "gallery"}
            onClick={() => { onSelectMode("gallery"); }}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              mode === "gallery"
                ? "bg-[#0B1215] text-[#F7F6F2]"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            All templates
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
        <div className="mt-8">
          <SplitSheetScrubber
            persona={activePersona}
            leftTemplate={leftTemplate}
            rightTemplate={rightTemplate}
            splitPercent={splitPercent}
            onSelectLeft={setLeftTemplate}
            onSelectRight={setRightTemplate}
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
