"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowUpDown } from "lucide-react";
import { PHONE_SHOWCASE_TEMPLATE_IDS, SHOWCASE_DEFAULTS, SHOWCASE_TEMPLATES } from "./demo-resume-data";
import type { LiveDemoState } from "./useLiveDemoLoop";

const PHONE_TEMPLATE_SET: ReadonlySet<string> = new Set(PHONE_SHOWCASE_TEMPLATE_IDS);
const DESKTOP_TEMPLATE_SET: ReadonlySet<string> = new Set(SHOWCASE_TEMPLATES.map((tpl) => tpl.id));
const EDITOR_TEMPLATE_IDS: readonly string[] = [
  ...new Set<string>(["modern", ...SHOWCASE_TEMPLATES.map((tpl) => tpl.id), ...PHONE_SHOWCASE_TEMPLATE_IDS]),
];

function templateVisibilityClass(id: string): string {
  if (!PHONE_TEMPLATE_SET.has(id)) return "max-md:hidden";
  if (!DESKTOP_TEMPLATE_SET.has(id)) return "md:hidden";
  return "";
}

function IdentityFieldsRow({
  state,
  onUpdate,
}: {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.hero");

  return (
    <div className="grid grid-cols-1 gap-3.5">
      <label className="block space-y-1.5" htmlFor="hero-full-name">
        <span
          className={`text-[13px] font-medium transition-colors duration-150 ${
            state.activeField === "name" ? "text-[#059669]" : "text-[#38474E]"
          }`}
        >
          {t("fieldFullName")}
        </span>
        <input
          id="hero-full-name"
          type="text"
          maxLength={36}
          value={state.fullName}
          onChange={(e) => { onUpdate({ fullName: e.target.value, activeField: "name" }); }}
          className={`w-full rounded-lg border bg-[#F7F6F2] px-3 py-2 text-sm font-medium text-[#0B1215] outline-none transition-[background-color,border-color,box-shadow] duration-150 ${
            state.activeField === "name"
              ? "border-[#0B1215] bg-white ring-1 ring-[#0B1215]/10"
              : "border-[#E5E3DB]"
          }`}
        />
      </label>

      <label className="block space-y-1.5" htmlFor="hero-job-title">
        <span
          className={`text-[13px] font-medium transition-colors duration-150 ${
            state.activeField === "role" ? "text-[#059669]" : "text-[#38474E]"
          }`}
        >
          {t("fieldRole")}
        </span>
        <input
          id="hero-job-title"
          type="text"
          maxLength={40}
          value={state.jobTitle}
          onChange={(e) => { onUpdate({ jobTitle: e.target.value, activeField: "role" }); }}
          className={`w-full rounded-lg border bg-[#F7F6F2] px-3 py-2 text-sm font-medium text-[#0B1215] outline-none transition-[background-color,border-color,box-shadow] duration-150 ${
            state.activeField === "role"
              ? "border-[#0B1215] bg-white ring-1 ring-[#0B1215]/10"
              : "border-[#E5E3DB]"
          }`}
        />
      </label>
    </div>
  );
}

function BulletRefineSection({
  state,
  onUpdate,
}: {
  state: LiveDemoState;
  onUpdate: (patch: Partial<LiveDemoState>) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.hero");

  return (
    <div className="space-y-1.5 border-t border-[#E5E3DB] pt-4">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="hero-experience-bullet"
          className={`text-[13px] font-medium transition-colors duration-150 ${
            state.activeField === "bullet" ? "text-[#059669]" : "text-[#38474E]"
          }`}
        >
          {t("fieldExperience")}
        </label>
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
          className="civy-press text-[13px] font-semibold text-[#059669] hover:text-[#047857]"
        >
          {state.aiPolished ? t("btnRevert") : t("btnImprove")}
        </button>
      </div>
      <textarea
        id="hero-experience-bullet"
        rows={3}
        maxLength={140}
        value={state.experienceBullet}
        onChange={(e) => {
          onUpdate({
            experienceBullet: e.target.value,
            activeField: "bullet",
            activeSectionId: "sec-experience",
          });
        }}
        className={`civy-blur-swap w-full resize-none rounded-lg border bg-[#F7F6F2] px-3 py-2 text-sm leading-relaxed text-[#0B1215] outline-none transition-[background-color,border-color,box-shadow] duration-150 ${
          state.activeField === "bullet"
            ? "border-[#0B1215] bg-white ring-1 ring-[#0B1215]/10"
            : "border-[#E5E3DB]"
        }`}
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
  const t = useTranslations("landing.hero");
  const tTpl = useTranslations("templates.names");

  return (
    <div className="flex h-full flex-col justify-between gap-5 border-b border-[#E5E3DB] bg-white p-4 sm:p-6 lg:border-b-0 lg:border-e">
      <div className="space-y-4">
        <IdentityFieldsRow state={state} onUpdate={onUpdate} />
        <BulletRefineSection state={state} onUpdate={onUpdate} />
      </div>

      <div className="space-y-3 border-t border-[#E5E3DB] pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#38474E]">{t("fieldTemplate")}</span>
          <button
            type="button"
            onClick={() => {
              onUpdate({
                reversedSections: !state.reversedSections,
                activeField: "reorder",
                activeSectionId: "sec-skills",
              });
            }}
            className="civy-press inline-flex items-center gap-1.5 text-[13px] font-medium text-[#38474E] hover:text-[#0B1215]"
          >
            <ArrowUpDown className="size-3.5" aria-hidden="true" />
            <span>{state.reversedSections ? t("orderExpFirst") : t("orderSkillsFirst")}</span>
          </button>
        </div>

        <div
          className="civy-no-scrollbar grid grid-cols-4 items-center gap-0.5 overflow-hidden rounded-lg bg-[#EDEAE1] p-1 max-md:touch-pan-y md:grid-cols-5 md:overflow-x-auto"
          role="tablist"
          aria-label={t("switchTemplateAria")}
        >
          {EDITOR_TEMPLATE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={state.template === id}
              onClick={() => { onUpdate({ template: id, activeField: "templates", activeSectionId: null }); }}
              className={`min-w-0 truncate rounded-md px-1 py-1.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150 max-md:min-h-11 ${templateVisibilityClass(id)} ${
                state.template === id
                  ? "bg-white text-[#0B1215] shadow-xs"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              {tTpl(id)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
