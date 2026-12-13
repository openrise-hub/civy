"use client";

import type React from "react";
import { useMemo, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import {
  type buildShowcaseResume,
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";
import { layerSrc, layerSrcSet } from "./layer-src";
import { ScaledRealResume } from "./ScaledRealResume";
import { ComparisonControlsPanel } from "./TemplateCompareControls";
import { clampScrubPercent, computePointerPercent } from "./template-scrubber";
import {
  buildPersonaResume,
  getLandingTemplateEntries,
  TemplateSpecimenGallery,
} from "./TemplateSpecimenGallery";
import { useScrollReveal } from "./useScrollReveal";

type ViewMode = "compare" | "gallery";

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
      className="relative select-none touch-none overflow-hidden bg-white shadow-[0_32px_90px_-24px_rgba(0,0,0,0.72)] ring-1 ring-white/15 cursor-ew-resize"
    >
      <div aria-hidden="true">
        <ScaledRealResume resume={rightResume} cropRatio={1} />
      </div>

      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${String(100 - splitPercent)}% 0 0)` }}
      >
        <ScaledRealResume resume={leftResume} cropRatio={1} />
      </div>

      <div
        className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#059669]"
        style={{ left: `${String(splitPercent)}%` }}
      >
        <div className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#059669] bg-[#0B1215] text-[#F7F6F2] shadow-lg">
          <GripVertical className="size-4" aria-hidden="true" />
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
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#F7F6F2] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Same history. Ten distinct voices.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#E5E3DB]/85">
          Your career data stays structured underneath, so changing templates shifts typography, spacing, and hierarchy instantly without breaking layout rules.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-5 border-b border-white/15" role="tablist" aria-label="Sample career role">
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
                    ? "border-[#059669] text-[#F7F6F2]"
                    : "border-transparent text-[#96A7AF] hover:text-[#F7F6F2]"
                }`}
              >
                {persona.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl border border-white/15 bg-white/5 p-1" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "compare"}
            onClick={() => { onSelectMode("compare"); }}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              mode === "compare"
                ? "bg-[#F7F6F2] text-[#0B1215]"
                : "text-[#E5E3DB] hover:text-[#F7F6F2]"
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
                ? "bg-[#F7F6F2] text-[#0B1215]"
                : "text-[#E5E3DB] hover:text-[#F7F6F2]"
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
  const [rightTemplate, setRightTemplate] = useState("executive");
  const [splitPercent, setSplitPercent] = useState(50);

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

  const leftName = entries.find(([key]) => key === leftTemplate)?.[1].name ?? leftTemplate;
  const rightName = entries.find(([key]) => key === rightTemplate)?.[1].name ?? rightTemplate;

  return (
    <section
      id="templates"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal relative overflow-hidden bg-[#0B1215] py-20 text-[#F7F6F2] md:py-28"
    >
      <img
        src={layerSrc("s2-scene.webp")}
        srcSet={layerSrcSet("s2-scene.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
      />
      <div className="civy-gallery-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ShowcaseControlsHeader
          personaId={personaId}
          mode={mode}
          onSelectPersona={setPersonaId}
          onSelectMode={setMode}
        />

        {mode === "compare" ? (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="lg:col-span-4">
              <ComparisonControlsPanel
                entries={entries}
                leftTemplate={leftTemplate}
                rightTemplate={rightTemplate}
                onSelectLeft={setLeftTemplate}
                onSelectRight={setRightTemplate}
              />
            </div>

            <div className="lg:col-span-8">
              <div className="mx-auto max-w-[460px]">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[#E5E3DB]">
                  <span>Left: {leftName}</span>
                  <span>Right: {rightName}</span>
                </div>
                <ScrubberStageBox
                  leftResume={leftResume}
                  rightResume={rightResume}
                  splitPercent={splitPercent}
                  onChangeSplit={setSplitPercent}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-10">
            <TemplateSpecimenGallery persona={activePersona} />
          </div>
        )}
      </div>
    </section>
  );
}
