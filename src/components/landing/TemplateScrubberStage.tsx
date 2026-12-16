"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Resume } from "@/types/resume";
import { InteractivePaperGrid, type GridCellClickInfo } from "./InteractivePaperGrid";
import { ScaledRealResume } from "./ScaledRealResume";
import { clampScrubPercent, computePointerPercent } from "./template-scrubber";

type EasterEggKey =
  | "glyphA4"
  | "glyphAts"
  | "glyphPdf"
  | "glyphCv"
  | "glyphRatio"
  | "glyphEmerald"
  | "glyphDimensions"
  | "glyphPlus";

const GLYPH_MESSAGE_KEYS: Record<string, EasterEggKey> = {
  A4: "glyphA4",
  ATS: "glyphAts",
  PDF: "glyphPdf",
  CV: "glyphCv",
  "1:1": "glyphRatio",
  "059669": "glyphEmerald",
  "210x297": "glyphDimensions",
  "+": "glyphPlus",
};

const CORNER_SLOTS = [
  { id: 0, buttonPos: "top-1.5 left-1.5", borderPos: "top-1.5 left-1.5 border-t border-l" },
  { id: 1, buttonPos: "top-1.5 right-1.5", borderPos: "top-1.5 right-1.5 border-t border-r" },
  { id: 2, buttonPos: "bottom-1.5 left-1.5", borderPos: "bottom-1.5 left-1.5 border-b border-l" },
  { id: 3, buttonPos: "bottom-1.5 right-1.5", borderPos: "bottom-1.5 right-1.5 border-r border-b" },
] as const;

function DraftingCornerTicks({
  ticksRef,
  activeCorners,
  onToggleCorner,
}: {
  ticksRef?: React.RefObject<HTMLDivElement | null> | undefined;
  activeCorners: Set<number>;
  onToggleCorner: (id: number) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase.easterEggs");

  return (
    <div ref={ticksRef} className="pointer-events-none absolute inset-0 z-10">
      {CORNER_SLOTS.map((slot) => {
        const active = activeCorners.has(slot.id);
        return (
          <button
            key={slot.id}
            type="button"
            data-scrubber-sheet="true"
            aria-pressed={active}
            aria-label={t("cornerAria")}
            onClick={() => { onToggleCorner(slot.id); }}
            className={`group pointer-events-auto absolute size-7 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#059669] ${slot.buttonPos}`}
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute size-3 transition-colors ${slot.borderPos} ${
                active
                  ? "border-[#059669]"
                  : "border-[#B8B3A6] group-hover:border-[#059669]/75"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

function PrintGuidesOverlay(): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      <div className="grid h-full w-full grid-cols-12 px-[6%]">
        {Array.from({ length: 12 }).map((_, idx) => (
          <div key={String(idx)} className="border-x border-[#059669]/12" />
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
}: {
  leftName: string;
  rightName: string;
  leftAccent: string;
  rightAccent: string;
}): React.JSX.Element {
  return (
    <div className="relative z-10 mb-3 flex w-full max-w-[440px] items-center justify-between gap-2 text-xs">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D3C6] bg-white px-2.5 py-1 font-semibold text-[#0B1215] shadow-2xs">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-[2px]"
          style={{ backgroundColor: leftAccent }}
        />
        <span>{leftName}</span>
      </span>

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
        className="absolute top-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[#059669]"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[#059669]"
      />
      <div
        className={`absolute top-1/2 left-1/2 flex h-12 w-4.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#059669]/85 bg-[#0B1215] shadow-[0_10px_28px_rgba(11,18,21,0.36)] transition-transform duration-150 group-hover/stage:scale-105 ${
          isDragging ? "scale-110 ring-4 ring-[#059669]/25" : ""
        }`}
      >
        <span aria-hidden="true" className="h-4.5 w-[2px] rounded-full bg-[#F7F6F2]/85" />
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
      data-scrubber-sheet="true"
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
      className="group/stage relative z-10 w-full max-w-[440px] cursor-ew-resize select-none touch-none overflow-hidden rounded-xl bg-white shadow-[0_24px_64px_-24px_rgba(11,18,21,0.38)] ring-1 ring-[#0B1215]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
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

function useMatEasterEggs() {
  const t = useTranslations("landing.showcase.easterEggs");
  const [activeCorners, setActiveCorners] = useState<Set<number>>(() => new Set());
  const [note, setNote] = useState<string | null>(null);
  const [noteNonce, setNoteNonce] = useState(0);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => { setNote(null); }, 3400);
    return () => { window.clearTimeout(timer); };
  }, [note, noteNonce]);

  const showNote = useCallback((text: string): void => {
    setNote(text);
    setNoteNonce((n) => n + 1);
  }, []);

  const handleToggleCorner = useCallback((id: number): void => {
    const next = new Set(activeCorners);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setActiveCorners(next);
    if (next.size === 4) {
      showNote(t("cornersLocked"));
    } else if (next.size > 0) {
      showNote(t("cornerProgress", { count: next.size }));
    }
  }, [activeCorners, showNote, t]);

  const handleMatCellClick = useCallback((info: GridCellClickInfo): void => {
    const key = info.glyph ? GLYPH_MESSAGE_KEYS[info.glyph] : undefined;
    showNote(key ? t(key) : t("matTap"));
  }, [showNote, t]);

  return {
    activeCorners,
    note,
    clearNote: () => { setNote(null); },
    handleToggleCorner,
    handleMatCellClick,
  };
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
  const eggs = useMatEasterEggs();

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden bg-[#EAE7DE] p-5 sm:p-7">
      <InteractivePaperGrid
        tileSize={28}
        lineColor="rgba(11, 18, 21, 0.05)"
        ignoreInsideSelector="[data-scrubber-sheet]"
        onCellClick={eggs.handleMatCellClick}
      />
      <DraftingCornerTicks
        ticksRef={cornerTicksRef}
        activeCorners={eggs.activeCorners}
        onToggleCorner={eggs.handleToggleCorner}
      />
      <SpecimenRulerHeader
        leftName={leftName}
        rightName={rightName}
        leftAccent={leftAccent}
        rightAccent={rightAccent}
      />
      <ScrubberSliderViewport
        leftResume={leftResume}
        rightResume={rightResume}
        splitPercent={splitPercent}
        showGuides={showGuides}
        onChangeSplit={onChangeSplit}
      />
      <div
        aria-live="polite"
        data-scrubber-sheet="true"
        className="relative z-10 mt-3 flex min-h-6 items-center justify-center"
      >
        {eggs.note ? (
          <button
            type="button"
            onClick={eggs.clearNote}
            className="civy-price-pop rounded-full border border-[#059669]/35 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1215] shadow-2xs"
          >
            {eggs.note}
          </button>
        ) : (
          <p className="text-center text-[11px] font-medium text-[#5A676D]">{t("scrubberHint")}</p>
        )}
      </div>
    </div>
  );
}
