"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { PlusIcon, Trash2Icon } from "lucide-react";

export interface ExpEntry {
  company: string;
  title: string;
  startDate: string;
  endDate: string;
  currentRole: boolean;
  description: string;
}

const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

function CheckboxControl({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  return (
    <span
      className="t-check"
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      <svg viewBox="0 0 10 8" aria-hidden="true">
        <path d="M1.5 4.5L3.5 6.5L8.5 1.5" />
      </svg>
    </span>
  );
}

function ExperienceEntryCard({
  exp,
  canRemove,
  onRemove,
  onUpdateField,
  onStartDateChange,
  onToggleCurrent,
}: {
  exp: ExpEntry;
  canRemove: boolean;
  onRemove: () => void;
  onUpdateField: (field: keyof ExpEntry, value: string) => void;
  onStartDateChange: (value: string) => void;
  onToggleCurrent: () => void;
}): React.JSX.Element {
  const t = useTranslations("onboarding");

  return (
    <div className="border rounded-lg p-4 space-y-3 relative">
      {canRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
        >
          <Trash2Icon size={14} />
        </button>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">{t("company")}</label>
          <input
            value={exp.company}
            onChange={(e) => { onUpdateField("company", e.target.value); }}
            placeholder={t("companyPlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">{t("role")}</label>
          <input
            value={exp.title}
            onChange={(e) => { onUpdateField("title", e.target.value); }}
            placeholder={t("rolePlaceholder")}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">{t("startDate")}</label>
          <input
            type="month"
            value={exp.startDate}
            onChange={(e) => { onStartDateChange(e.target.value); }}
            className={`${INPUT_CLASS} bg-white`}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">{t("endDate")}</label>
          <input
            type="month"
            value={exp.currentRole ? "" : exp.endDate}
            disabled={exp.currentRole}
            onChange={(e) => {
              if (exp.startDate && e.target.value < exp.startDate) return;
              onUpdateField("endDate", e.target.value);
            }}
            className={`${INPUT_CLASS} bg-white disabled:opacity-50`}
          />
          <label className="flex items-center gap-1 mt-1 cursor-pointer">
            <CheckboxControl checked={exp.currentRole} onToggle={onToggleCurrent} />
            <span className="text-xs text-muted-foreground">{t("currentRole")}</span>
          </label>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">{t("whatDid")}</label>
        <textarea
          value={exp.description}
          onChange={(e) => { onUpdateField("description", e.target.value); }}
          rows={3}
          placeholder={t("whatDidPlaceholder")}
          className={`${INPUT_CLASS} resize-none`}
        />
      </div>
    </div>
  );
}

interface ExperienceStepProps {
  experience: ExpEntry[];
  setExperience: React.Dispatch<React.SetStateAction<ExpEntry[]>>;
  noExperience: boolean;
  setNoExperience: (value: boolean) => void;
  projectDescription: string;
  setProjectDescription: (value: string) => void;
  currentMonth: string;
}

function createBlankExperience(currentMonth: string): ExpEntry {
  return {
    company: "",
    title: "",
    startDate: currentMonth,
    endDate: currentMonth,
    currentRole: false,
    description: "",
  };
}

function applyStartDate(entry: ExpEntry, nextStart: string): ExpEntry {
  const nextEnd =
    !entry.currentRole && entry.endDate && nextStart > entry.endDate ? nextStart : entry.endDate;
  return { ...entry, startDate: nextStart, endDate: nextEnd };
}

function applyCurrentToggle(entry: ExpEntry, currentMonth: string): ExpEntry {
  const nextCurrent = !entry.currentRole;
  return {
    ...entry,
    currentRole: nextCurrent,
    endDate: nextCurrent ? "" : entry.endDate || currentMonth,
  };
}

export function ExperienceStep({
  experience,
  setExperience,
  noExperience,
  setNoExperience,
  projectDescription,
  setProjectDescription,
  currentMonth,
}: ExperienceStepProps): React.JSX.Element {
  const t = useTranslations("onboarding");

  const mapEntry = (index: number, fn: (entry: ExpEntry) => ExpEntry): void => {
    setExperience((prev) => prev.map((entry, idx) => (idx === index ? fn(entry) : entry)));
  };

  return (
    <div className="t-page space-y-4" data-page-id="2">
      <label className="flex items-center gap-2 cursor-pointer">
        <CheckboxControl checked={noExperience} onToggle={() => { setNoExperience(!noExperience); }} />
        <span className="text-sm">{t("noExperience")}</span>
      </label>

      {noExperience ? (
        <div>
          <label className="block text-sm font-medium mb-1">{t("projectDescription")}</label>
          <textarea
            value={projectDescription}
            onChange={(e) => { setProjectDescription(e.target.value); }}
            rows={4}
            placeholder={t("projectDescriptionPlaceholder")}
            className={`${INPUT_CLASS} resize-none`}
          />
        </div>
      ) : (
        <>
          {experience.map((exp, idx) => (
            <ExperienceEntryCard
              key={idx}
              exp={exp}
              canRemove={experience.length > 1}
              onRemove={() => {
                if (window.confirm(t("confirmRemoveExperience"))) {
                  setExperience((prev) => prev.filter((_, i) => i !== idx));
                }
              }}
              onUpdateField={(field, value) => { mapEntry(idx, (e) => ({ ...e, [field]: value })); }}
              onStartDateChange={(value) => { mapEntry(idx, (e) => applyStartDate(e, value)); }}
              onToggleCurrent={() => { mapEntry(idx, (e) => applyCurrentToggle(e, currentMonth)); }}
            />
          ))}
          {experience.length < 5 ? (
            <button
              type="button"
              onClick={() => { setExperience((prev) => [...prev, createBlankExperience(currentMonth)]); }}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <PlusIcon size={14} />
              {t("addRole")}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
