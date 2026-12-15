"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";
import type { ShowcasePersonaPreset } from "./demo-resume-data";
import { computeShowcaseScrollMotion } from "./showcase-scroll";

interface ShowcaseScrollRefs {
  sectionRef: React.RefObject<HTMLElement | null>;
  stageCardRef: React.RefObject<HTMLDivElement | null>;
  leftRailRef: React.RefObject<HTMLDivElement | null>;
  rightRailRef: React.RefObject<HTMLDivElement | null>;
  cornerTicksRef: React.RefObject<HTMLDivElement | null>;
}

function resetStageStyles(refs: ShowcaseScrollRefs): void {
  if (refs.stageCardRef.current) refs.stageCardRef.current.style.transform = "none";
  if (refs.leftRailRef.current) refs.leftRailRef.current.style.transform = "none";
  if (refs.rightRailRef.current) refs.rightRailRef.current.style.transform = "none";
  if (refs.cornerTicksRef.current) {
    refs.cornerTicksRef.current.style.transform = "none";
    refs.cornerTicksRef.current.style.opacity = "1";
  }
}

export function useTemplateShowcaseScroll({
  sectionRef,
  stageCardRef,
  leftRailRef,
  rightRailRef,
  cornerTicksRef,
  active,
  caliperDriven,
  onScrollSplit,
}: ShowcaseScrollRefs & {
  active: boolean;
  caliperDriven: boolean;
  onScrollSplit: (nextPercent: number) => void;
}): void {
  const caliperDrivenRef = useRef(caliperDriven);
  const onScrollSplitRef = useRef(onScrollSplit);
  const lastEmittedRef = useRef<number | null>(null);

  useEffect(() => {
    caliperDrivenRef.current = caliperDriven;
  }, [caliperDriven]);

  useEffect(() => {
    onScrollSplitRef.current = onScrollSplit;
  }, [onScrollSplit]);

  useEffect(() => {
    const refs: ShowcaseScrollRefs = {
      sectionRef,
      stageCardRef,
      leftRailRef,
      rightRailRef,
      cornerTicksRef,
    };

    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resetStageStyles(refs);
      return;
    }

    let rafId = 0;

    const applyFrame = (): void => {
      rafId = 0;
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;

      const rect = sectionEl.getBoundingClientRect();
      const motion = computeShowcaseScrollMotion(rect.top, rect.height, window.innerHeight);

      if (stageCardRef.current) stageCardRef.current.style.transform = motion.tableTransform;
      if (leftRailRef.current) leftRailRef.current.style.transform = motion.leftRailTransform;
      if (rightRailRef.current) rightRailRef.current.style.transform = motion.rightRailTransform;
      if (cornerTicksRef.current) {
        cornerTicksRef.current.style.transform =
          motion.ticksScale === 1 ? "none" : `scale(${String(motion.ticksScale)})`;
        cornerTicksRef.current.style.opacity = String(motion.ticksOpacity);
      }

      if (caliperDrivenRef.current && motion.caliperPercent !== lastEmittedRef.current) {
        lastEmittedRef.current = motion.caliperPercent;
        onScrollSplitRef.current(motion.caliperPercent);
      }
    };

    const schedule = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(applyFrame);
    };

    applyFrame();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [active, sectionRef, stageCardRef, leftRailRef, rightRailRef, cornerTicksRef]);
}

export type ShowcaseViewMode = "compare" | "gallery";

export function useShowcaseWorkbenchState(refs: ShowcaseScrollRefs) {
  const [selectedMode, setSelectedMode] = useState<ShowcaseViewMode>("compare");
  const [renderedMode, setRenderedMode] = useState<ShowcaseViewMode>("compare");
  const [sweep, setSweep] = useState<{
    active: boolean;
    direction: 1 | -1;
    runId: number;
    targetMode: ShowcaseViewMode;
  }>({ active: false, direction: 1, runId: 0, targetMode: "compare" });
  const [personaId, setPersonaId] = useState<ShowcasePersonaPreset["id"]>("architect");
  const [leftTemplate, setLeftTemplate] = useState("carbon");
  const [rightTemplate, setRightTemplate] = useState("executive");
  const [splitPercent, setSplitPercent] = useState(50);
  const [showGuides, setShowGuides] = useState(false);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);

  useTemplateShowcaseScroll({
    ...refs,
    active: renderedMode === "compare",
    caliperDriven: renderedMode === "compare" && !hasUserInteracted,
    onScrollSplit: setSplitPercent,
  });

  const handleModeChange = (nextMode: ShowcaseViewMode): void => {
    if (nextMode === selectedMode) return;
    setHasUserInteracted(true);
    setSelectedMode(nextMode);
    setSweep((prev) => ({
      active: true,
      direction: nextMode === "gallery" ? 1 : -1,
      runId: prev.runId + 1,
      targetMode: nextMode,
    }));
  };

  return {
    selectedMode,
    renderedMode,
    setRenderedMode,
    sweep,
    setSweep,
    personaId,
    leftTemplate,
    rightTemplate,
    splitPercent,
    showGuides,
    handleModeChange,
    onSelectPersona: (id: ShowcasePersonaPreset["id"]) => { setHasUserInteracted(true); setPersonaId(id); },
    onSelectPair: (nextLeft: string, nextRight: string) => {
      setHasUserInteracted(true);
      setLeftTemplate(nextLeft);
      setRightTemplate(nextRight);
    },
    onSwapSides: () => {
      setHasUserInteracted(true);
      setLeftTemplate(rightTemplate);
      setRightTemplate(leftTemplate);
    },
    onToggleGuides: () => { setHasUserInteracted(true); setShowGuides((prev) => !prev); },
    onSelectLeft: (next: string) => { setHasUserInteracted(true); setLeftTemplate(next); },
    onSelectRight: (next: string) => { setHasUserInteracted(true); setRightTemplate(next); },
    onChangeSplit: (next: number) => { setHasUserInteracted(true); setSplitPercent(next); },
  };
}
