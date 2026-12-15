"use client";

import type React from "react";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Resume } from "@/types/resume";
import { ScaledRealResume } from "./ScaledRealResume";
import { clampScrubPercent, computePointerPercent } from "./template-scrubber";

function DraftingCornerTicks({
  ticksRef,
}: {
  ticksRef?: React.RefObject<HTMLDivElement | null> | undefined;
}): React.JSX.Element {
  return (
    <div ref={ticksRef} className="pointer-events-none absolute inset-0">
      <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-3 border-t border-l border-[#B8B3A6]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 size-3 border-t border-r border-[#B8B3A6]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 size-3 border-b border-l border-[#B8B3A6]" />
      <span aria-hidden="true" className="pointer-events-none absolute right-3 bottom-3 size-3 border-r border-b border-[#B8B3A6]" />
    </div>
  );
}

function PrintGuidesOverlay(): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      <div className="grid h-full w-full grid-cols-12 px-[6%]">
        {Array.from({ length: 12 }).map((_, idx) => (
          <div
            key={String(idx)}
            className="border-x border-[#059669]/12"
          />
        ))}
      </div>
      <div className="absolute inset-[6%] border border-dashed border-[#059669]/55" />
      <span className="civy-price-pop absolute top-2 right-2 rounded bg-[#059669] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#F7F6F2]">
        {t("paperSpec")}
      </span>
    </div>
  );
}

function SpecimenRulerHeader({
  leftName,
  rightName,
  leftAccent,
  rightAccent,
  splitPercent,
  onResetSplit,
}: {
  leftName: string;
  rightName: string;
  leftAccent: string;
  rightAccent: string;
  splitPercent: number;
  onResetSplit: () => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="mb-3 flex w-full max-w-[440px] items-center justify-between gap-2 text-xs">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D3C6] bg-white px-2.5 py-1 font-semibold text-[#0B1215] shadow-2xs">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-[2px]"
          style={{ backgroundColor: leftAccent }}
        />
        <span>{leftName}</span>
      </span>

      <button
        type="button"
        onClick={onResetSplit}
        title={t("resetSplitTitle")}
        className="civy-press rounded-full border border-[#D8D3C6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#38474E] tabular-nums transition-colors hover:border-[#0B1215] hover:text-[#0B1215]"
      >
        {splitPercent}% / {100 - splitPercent}%
      </button>

      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D3C6] bg-white px-2.5 py-1 font-semibold text-[#0B1215] shadow-2xs">
        <span>{rightName}</span>
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-[2px]"
          style={{ backgroundColor: rightAccent }}
        />
      </span>
    </div>
  );
}

function ArchitecturalCaliperRail({
  splitPercent,
  isDragging,
}: {
  splitPercent: number;
  isDragging: boolean;
}): React.JSX.Element {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-[#059669]"
      style={{ left: `${String(splitPercent)}%` }}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 left-1/2 h-2 w-3 -translate-x-1/2 bg-[#059669]"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 h-2 w-3 -translate-x-1/2 bg-[#059669]"
      />
      <span
        aria-hidden="true"
        className={`absolute top-6 left-1/2 -translate-x-1/2 rounded-md bg-[#059669] px-2 py-0.5 text-[11px] font-semibold text-[#F7F6F2] tabular-nums shadow-md transition-opacity duration-150 ${
          isDragging ? "opacity-100" : "opacity-0"
        }`}
      >
        {splitPercent}%
      </span>
      <div
        className={`absolute top-1/2 left-1/2 flex h-11 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border border-[#059669]/80 bg-[#0B1215] text-[#F7F6F2] shadow-[0_10px_28px_rgba(11,18,21,0.38)] transition-transform duration-150 ${
          isDragging ? "scale-105 ring-4 ring-[#059669]/25" : "scale-100"
        }`}
      >
        <ChevronLeft className="size-3 shrink-0 text-[#96A7AF]" aria-hidden="true" />
        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[#059669]" />
        <ChevronRight className="size-3 shrink-0 text-[#96A7AF]" aria-hidden="true" />
      </div>
    </div>
  );
}

function computeKeySplitPercent(key: string, current: number): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampScrubPercent(current - 4);
    case "ArrowRight":
      return clampScrubPercent(current + 4);
    case "Home":
      return 8;
    case "End":
      return 92;
    case "0":
      return 50;
    default:
      return null;
  }
}

function ScrubberSliderViewport({
  leftResume,
  rightResume,
  splitPercent,
  showGuides,
  onChangeSplit,
}: {
  leftResume: Resume;
  rightResume: Resume;
  splitPercent: number;
  showGuides: boolean;
  onChangeSplit: (next: number) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const updateFromClientX = (clientX: number): void => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onChangeSplit(computePointerPercent(clientX, rect.left, rect.width));
  };

  const stopDrag = (): void => {
    draggingRef.current = false;
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    const next = computeKeySplitPercent(e.key, splitPercent);
    if (next === null) return;
    e.preventDefault();
    onChangeSplit(next);
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        draggingRef.current = true;
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => { if (draggingRef.current) updateFromClientX(e.clientX); }}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onDoubleClick={() => { onChangeSplit(50); }}
      role="slider"
      aria-label={t("scrubberAria")}
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={splitPercent}
      tabIndex={0}
      dir="ltr"
      onKeyDown={handleKeyDown}
      className="relative w-full max-w-[440px] cursor-ew-resize select-none touch-none overflow-hidden bg-white shadow-[0_24px_64px_-24px_rgba(11,18,21,0.38)] ring-1 ring-[#0B1215]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
    >
      <div aria-hidden="true">
        <ScaledRealResume resume={rightResume} cropRatio={1} />
      </div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${String(100 - splitPercent)}% 0 0)` }}>
        <ScaledRealResume resume={leftResume} cropRatio={1} />
      </div>
      {showGuides ? <PrintGuidesOverlay /> : null}
      <ArchitecturalCaliperRail splitPercent={splitPercent} isDragging={isDragging} />
    </div>
  );
}

export function TemplateScrubberStage({
  leftName,
  rightName,
  leftAccent,
  rightAccent,
  leftResume,
  rightResume,
  splitPercent,
  showGuides,
  cornerTicksRef,
  onChangeSplit,
}: {
  leftName: string;
  rightName: string;
  leftAccent: string;
  rightAccent: string;
  leftResume: Resume;
  rightResume: Resume;
  splitPercent: number;
  showGuides: boolean;
  cornerTicksRef?: React.RefObject<HTMLDivElement | null>;
  onChangeSplit: (next: number) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="civy-drafting-mat relative flex flex-col items-center justify-center overflow-hidden p-5 sm:p-7">
      <DraftingCornerTicks ticksRef={cornerTicksRef} />
      <SpecimenRulerHeader
        leftName={leftName}
        rightName={rightName}
        leftAccent={leftAccent}
        rightAccent={rightAccent}
        splitPercent={splitPercent}
        onResetSplit={() => { onChangeSplit(50); }}
      />
      <ScrubberSliderViewport
        leftResume={leftResume}
        rightResume={rightResume}
        splitPercent={splitPercent}
        showGuides={showGuides}
        onChangeSplit={onChangeSplit}
      />
      <p className="mt-3 text-center text-[11px] font-medium text-[#5A676D]">
        {t("scrubberHint")}
      </p>
    </div>
  );
}
