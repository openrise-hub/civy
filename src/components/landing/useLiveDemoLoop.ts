"use client";

import { useEffect, useState } from "react";
import { SHOWCASE_DEFAULTS, SHOWCASE_TEMPLATES } from "./demo-resume-data";

export type DemoFieldFocus = "none" | "name" | "role" | "bullet" | "templates" | "reorder";
export type DemoStatusKey =
  | "typing"
  | "editingExperience"
  | "improving"
  | "improved"
  | "reordered"
  | "saved";

export interface LiveDemoState {
  fullName: string;
  jobTitle: string;
  experienceBullet: string;
  template: string;
  reversedSections: boolean;
  activeField: DemoFieldFocus;
  activeSectionId: string | null;
  aiPolishing: boolean;
  aiPolished: boolean;
  statusText: string;
  statusKey: DemoStatusKey;
}

const LOOP_LENGTH = 246;

function sliceProgress(text: string, step: number, totalSteps: number): string {
  const ratio = Math.min(1, Math.max(0, step / Math.max(1, totalSteps)));
  return text.slice(0, Math.ceil(text.length * ratio));
}

function resolveTemplateForTick(tick: number): string {
  if (tick < 133) return SHOWCASE_DEFAULTS.template;
  const slot = Math.floor((tick - 133) / 15);
  const clamped = Math.min(SHOWCASE_TEMPLATES.length - 1, Math.max(0, slot));
  return SHOWCASE_TEMPLATES[clamped]?.id ?? SHOWCASE_DEFAULTS.template;
}

function buildTemplateAndReorderFrame(t: number): LiveDemoState {
  const reversed = t >= 208 && t <= 232;
  return {
    fullName: SHOWCASE_DEFAULTS.fullName,
    jobTitle: SHOWCASE_DEFAULTS.jobTitle,
    experienceBullet: SHOWCASE_DEFAULTS.polishedBullet,
    template: resolveTemplateForTick(t),
    reversedSections: reversed,
    activeField: reversed ? "reorder" : "templates",
    activeSectionId: reversed ? "sec-skills" : null,
    aiPolishing: false,
    aiPolished: true,
    statusText: reversed ? "Reordered sections" : "Saved",
    statusKey: reversed ? "reordered" : "saved",
  };
}

function buildPolishFrame(t: number): LiveDemoState {
  const polished = t >= 120;
  return {
    fullName: SHOWCASE_DEFAULTS.fullName,
    jobTitle: SHOWCASE_DEFAULTS.jobTitle,
    experienceBullet: polished ? SHOWCASE_DEFAULTS.polishedBullet : SHOWCASE_DEFAULTS.plainBullet,
    template: SHOWCASE_DEFAULTS.template,
    reversedSections: false,
    activeField: "bullet",
    activeSectionId: "sec-experience",
    aiPolishing: !polished,
    aiPolished: polished,
    statusText: polished ? "Improved" : "Improving...",
    statusKey: polished ? "improved" : "improving",
  };
}

export function computeDemoTick(tick: number): LiveDemoState {
  const t = tick % LOOP_LENGTH;

  if (t <= 26) {
    return {
      fullName: sliceProgress(SHOWCASE_DEFAULTS.fullName, t, 22),
      jobTitle: "",
      experienceBullet: SHOWCASE_DEFAULTS.plainBullet,
      template: SHOWCASE_DEFAULTS.template,
      reversedSections: false,
      activeField: "name",
      activeSectionId: null,
      aiPolishing: false,
      aiPolished: false,
      statusText: "Typing...",
      statusKey: "typing",
    };
  }

  if (t <= 60) {
    return {
      fullName: SHOWCASE_DEFAULTS.fullName,
      jobTitle: sliceProgress(SHOWCASE_DEFAULTS.jobTitle, t - 27, 28),
      experienceBullet: SHOWCASE_DEFAULTS.plainBullet,
      template: SHOWCASE_DEFAULTS.template,
      reversedSections: false,
      activeField: "role",
      activeSectionId: null,
      aiPolishing: false,
      aiPolished: false,
      statusText: "Typing...",
      statusKey: "typing",
    };
  }

  if (t <= 108) {
    return {
      fullName: SHOWCASE_DEFAULTS.fullName,
      jobTitle: SHOWCASE_DEFAULTS.jobTitle,
      experienceBullet: sliceProgress(SHOWCASE_DEFAULTS.plainBullet, t - 61, 40),
      template: SHOWCASE_DEFAULTS.template,
      reversedSections: false,
      activeField: "bullet",
      activeSectionId: "sec-experience",
      aiPolishing: false,
      aiPolished: false,
      statusText: "Editing Experience...",
      statusKey: "editingExperience",
    };
  }

  if (t <= 132) return buildPolishFrame(t);
  return buildTemplateAndReorderFrame(t);
}

function shouldStartPaused(): boolean {
  if (typeof window === "undefined") return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get("screenshot") === "1" || params.get("reducedMotion") === "1") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface LiveDemoController {
  state: LiveDemoState;
  autoPlay: boolean;
  setAutoPlay: (next: boolean) => void;
  updateField: (patch: Partial<LiveDemoState>) => void;
}

export function resolveStaticDemoState(
  manual: LiveDemoState,
  staticTemplates: readonly string[],
): LiveDemoState {
  const fallback = staticTemplates[0];
  if (fallback === undefined || staticTemplates.includes(manual.template)) return manual;
  return { ...manual, template: fallback };
}

export function useLiveDemoLoop(
  active: boolean,
  staticTemplates: readonly string[] | null = null,
): LiveDemoController {
  const [autoPlay, setAutoPlay] = useState(true);
  const [tick, setTick] = useState(124);
  const [manual, setManual] = useState<LiveDemoState>(() => computeDemoTick(124));

  useEffect(() => {
    if (shouldStartPaused()) {
      const id = window.setTimeout(() => {
        setAutoPlay(false);
      }, 0);
      return () => {
        window.clearTimeout(id);
      };
    }
    if (!autoPlay || !active || staticTemplates !== null) return;
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % LOOP_LENGTH);
    }, 65);
    return () => {
      window.clearInterval(id);
    };
  }, [active, autoPlay, staticTemplates]);

  const looping = autoPlay && staticTemplates === null;
  const activeState = looping
    ? computeDemoTick(tick)
    : resolveStaticDemoState(manual, staticTemplates ?? []);

  const updateField = (patch: Partial<LiveDemoState>): void => {
    setAutoPlay(false);
    setManual({ ...activeState, ...patch, statusText: "Saved", statusKey: "saved" });
  };

  return {
    state: activeState,
    autoPlay: looping,
    setAutoPlay: (next) => {
      if (next) setTick(0);
      setAutoPlay(next);
    },
    updateField,
  };
}
