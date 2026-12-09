"use client";

import type React from "react";
import { useMemo } from "react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import {
  ArrowUpDown,
  Download,
  GripVertical,
  History,
  LayoutTemplate,
  Layers,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { buildShowcaseResume, SHOWCASE_DEFAULTS, SHOWCASE_TEMPLATES } from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";
import { type DemoFieldFocus, type LiveDemoState, useLiveDemoLoop } from "./useLiveDemoLoop";

function StudioRail({ activeField }: { activeField: DemoFieldFocus }): React.JSX.Element {
  const items = [
    { id: "sections", icon: Layers, label: "Sections", active: activeField === "name" || activeField === "role" || activeField === "bullet" || activeField === "reorder" },
    { id: "templates", icon: LayoutTemplate, label: "Templates", active: activeField === "templates" },
    { id: "ai", icon: Sparkles, label: "AI Polish", active: activeField === "bullet" },
    { id: "history", icon: History, label: "History", active: false },
  ];

  return (
    <aside className="civy-app-rail" aria-label="Editor navigation preview">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.id}
            className="civy-app-rail-item"
            data-active={item.active}
            title={item.label}
          >
            <Icon className="size-4" aria-hidden="true" />
          </div>
        );
      })}
    </aside>
  );
}

interface EditorFormPaneProps {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}

function TemplateAndSectionControls({ state, onUpdate }: EditorFormPaneProps): React.JSX.Element {
  const orderedLabels = state.reversedSections
    ? ["Skills", "Experience", "Education"]
    : ["Experience", "Skills", "Education"];

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#d7d2c6]">
            Live templates
          </span>
          <button
            type="button"
            className="civy-mini-action"
            data-active={state.activeField === "reorder"}
            onClick={() => {
              onUpdate({
                reversedSections: !state.reversedSections,
                activeField: "reorder",
                activeSectionId: "sec-skills",
              });
            }}
          >
            <ArrowUpDown className="size-3" aria-hidden="true" />
            <span>Reorder</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Switch live resume template">
          {SHOWCASE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="civy-tpl-chip"
              data-active={state.template === tpl.id}
              onClick={() => {
                onUpdate({ template: tpl.id, activeField: "templates", activeSectionId: null });
              }}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-1.5 pt-0.5">
        {orderedLabels.map((label) => (
          <span key={label} className="civy-section-pill">
            <GripVertical className="size-3 opacity-60" aria-hidden="true" />
            <span>{label}</span>
          </span>
        ))}
      </div>
    </>
  );
}

function EditorFormPane({ state, onUpdate }: EditorFormPaneProps): React.JSX.Element {
  return (
    <div className="civy-app-form-pane">
      <div className="grid grid-cols-2 gap-2">
        <label className="civy-specimen-field" htmlFor="studio-full-name">
          <span>Full name</span>
          <div className="civy-input-wrap" data-focused={state.activeField === "name"}>
            <input
              id="studio-full-name"
              name="fullName"
              type="text"
              value={state.fullName}
              maxLength={36}
              onChange={(e) => {
                onUpdate({ fullName: e.target.value, activeField: "name" });
              }}
            />
          </div>
        </label>

        <label className="civy-specimen-field" htmlFor="studio-job-title">
          <span>Job title</span>
          <div className="civy-input-wrap" data-focused={state.activeField === "role"}>
            <input
              id="studio-job-title"
              name="jobTitle"
              type="text"
              value={state.jobTitle}
              maxLength={40}
              onChange={(e) => {
                onUpdate({ jobTitle: e.target.value, activeField: "role" });
              }}
            />
          </div>
        </label>
      </div>

      <div className="civy-app-block-card" data-focused={state.activeField === "bullet"}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#d7d2c6]">
            Experience
          </span>
          <button
            type="button"
            className="civy-ai-chip"
            data-active={state.aiPolishing || state.aiPolished}
            onClick={() => {
              onUpdate({
                experienceBullet: state.aiPolished
                  ? SHOWCASE_DEFAULTS.plainBullet
                  : SHOWCASE_DEFAULTS.polishedBullet,
                aiPolished: !state.aiPolished,
                aiPolishing: false,
                activeField: "bullet",
                activeSectionId: "sec-experience",
              });
            }}
          >
            <Sparkles className="size-3" aria-hidden="true" />
            <span>{state.aiPolishing ? "Polishing..." : "Improve with AI"}</span>
          </button>
        </div>
        <textarea
          id="studio-experience-bullet"
          name="experienceBullet"
          rows={2}
          value={state.experienceBullet}
          maxLength={140}
          aria-label="Experience achievement bullet"
          onChange={(e) => {
            onUpdate({
              experienceBullet: e.target.value,
              activeField: "bullet",
              activeSectionId: "sec-experience",
            });
          }}
        />
      </div>

      <TemplateAndSectionControls state={state} onUpdate={onUpdate} />
    </div>
  );
}

export function LivePreviewSpecimen(): React.JSX.Element {
  const { state, autoPlay, setAutoPlay, updateField } = useLiveDemoLoop();

  const liveResume = useMemo(
    () =>
      buildShowcaseResume({
        fullName: state.fullName,
        jobTitle: state.jobTitle,
        experienceBullet: state.experienceBullet,
        template: state.template,
        reversedSections: state.reversedSections,
      }),
    [
      state.fullName,
      state.jobTitle,
      state.experienceBullet,
      state.template,
      state.reversedSections,
    ],
  );

  return (
    <div className="civy-studio-frame" aria-label="Interactive Civy editor live preview">
      <div className="civy-studio-topbar">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="text-base text-[#f4f1ea] shrink-0"
            style={{ fontFamily: "var(--font-civy-display), Georgia, serif" }}
          >
            Civy
          </span>
          <span className="text-xs text-[#d7d2c6] truncate">Clara_Lindqvist_CV.pdf</span>
          <span className="hidden sm:inline-block rounded-full bg-[rgba(217,247,190,0.14)] px-2.5 py-0.5 text-[11px] font-medium text-[#d9f7be]">
            {state.statusText}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="civy-mini-action"
            onClick={() => {
              setAutoPlay(!autoPlay);
            }}
            aria-label={autoPlay ? "Pause automatic demo" : "Play automatic demo"}
          >
            {autoPlay ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
            <span>{autoPlay ? "Pause" : "Auto demo"}</span>
          </button>
          <StudioTransitionLink href="/dashboard" className="civy-mini-primary">
            <Download className="size-3" aria-hidden="true" />
            <span className="hidden sm:inline">Export PDF</span>
          </StudioTransitionLink>
        </div>
      </div>

      <div className="civy-studio-grid">
        <StudioRail activeField={state.activeField} />
        <EditorFormPane state={state} onUpdate={updateField} />
        <div className="civy-studio-canvas-pane">
          <ScaledRealResume
            resume={liveResume}
            activeSectionId={state.activeSectionId}
            cropRatio={0.76}
          />
        </div>
      </div>
    </div>
  );
}
