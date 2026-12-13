"use client";

import type React from "react";
import { ArrowUpDown, Sparkles } from "lucide-react";
import { SHOWCASE_DEFAULTS, SHOWCASE_TEMPLATES } from "./demo-resume-data";
import type { LiveDemoState } from "./useLiveDemoLoop";

function IdentityFieldsRow({
  state,
  onUpdate,
}: {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="block space-y-1" htmlFor="hero-full-name">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#38474E]">
          Full name
        </span>
        <input
          id="hero-full-name"
          type="text"
          maxLength={36}
          value={state.fullName}
          onChange={(e) => { onUpdate({ fullName: e.target.value, activeField: "name" }); }}
          className={`w-full rounded-lg border bg-[#F7F6F2] px-3 py-1.5 text-sm font-medium text-[#0B1215] outline-none transition-colors ${
            state.activeField === "name" ? "border-[#059669] bg-white" : "border-[#E5E3DB]"
          }`}
        />
      </label>

      <label className="block space-y-1" htmlFor="hero-job-title">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#38474E]">
          Headline
        </span>
        <input
          id="hero-job-title"
          type="text"
          maxLength={40}
          value={state.jobTitle}
          onChange={(e) => { onUpdate({ jobTitle: e.target.value, activeField: "role" }); }}
          className={`w-full rounded-lg border bg-[#F7F6F2] px-3 py-1.5 text-sm font-medium text-[#0B1215] outline-none transition-colors ${
            state.activeField === "role" ? "border-[#059669] bg-white" : "border-[#E5E3DB]"
          }`}
        />
      </label>
    </div>
  );
}

function BulletRefineBox({
  state,
  onUpdate,
}: {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}): React.JSX.Element {
  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        state.activeField === "bullet" ? "border-[#059669] bg-[#059669]/[0.03]" : "border-[#E5E3DB] bg-[#F7F6F2]/60"
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#38474E]">
          Experience highlight
        </span>
        <button
          type="button"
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
          className="civy-press inline-flex items-center gap-1 rounded-md border border-[#059669]/35 bg-[#059669]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#047857] hover:bg-[#059669] hover:text-white"
        >
          <Sparkles className="size-3" aria-hidden="true" />
          <span>{state.aiPolished ? "Revert copy" : "Improve bullet"}</span>
        </button>
      </div>
      <textarea
        id="hero-experience-bullet"
        rows={2}
        maxLength={140}
        value={state.experienceBullet}
        aria-label="Experience achievement bullet"
        onChange={(e) => {
          onUpdate({
            experienceBullet: e.target.value,
            activeField: "bullet",
            activeSectionId: "sec-experience",
          });
        }}
        className="civy-blur-swap w-full resize-none bg-transparent text-xs leading-relaxed text-[#0B1215] outline-none"
        data-transitioning={state.aiPolishing}
      />
    </div>
  );
}

export function StudioEditorControls({
  state,
  onUpdate,
}: {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col justify-between gap-4 border-b lg:border-b-0 lg:border-r border-[#E5E3DB] bg-white p-4 sm:p-5">
      <div className="space-y-3.5">
        <IdentityFieldsRow state={state} onUpdate={onUpdate} />
        <BulletRefineBox state={state} onUpdate={onUpdate} />
      </div>

      <div className="space-y-2.5 border-t border-[#E5E3DB] pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#38474E]">
            Layout &amp; section order
          </span>
          <button
            type="button"
            onClick={() => {
              onUpdate({
                reversedSections: !state.reversedSections,
                activeField: "reorder",
                activeSectionId: "sec-skills",
              });
            }}
            className="civy-press inline-flex items-center gap-1 rounded-md border border-[#E5E3DB] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-semibold text-[#0B1215] hover:border-[#0B1215]"
          >
            <ArrowUpDown className="size-3" aria-hidden="true" />
            <span>{state.reversedSections ? "Experience first" : "Skills first"}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Switch live resume template">
          {SHOWCASE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => { onUpdate({ template: tpl.id, activeField: "templates", activeSectionId: null }); }}
              className={`civy-press rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                state.template === tpl.id
                  ? "border-[#0B1215] bg-[#0B1215] text-[#F7F6F2]"
                  : "border-[#E5E3DB] bg-[#F7F6F2] text-[#38474E] hover:border-[#0B1215] hover:text-[#0B1215]"
              }`}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
