"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { FileEditIcon, PlusIcon, Trash2Icon } from "lucide-react";

export interface EduEntry {
  degree: string;
  field: string;
  institution: string;
  year: string;
}

const DEGREES = ["High School", "Associate", "Bachelor", "Master", "PhD"] as const;
const GRAD_YEARS = Array.from({ length: 50 }, (_, idx) => String(2026 - idx));
const INPUT_CLASS =
  "w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

function EducationEntryCard({
  index,
  edu,
  canRemove,
  onUpdate,
  onRemove,
}: {
  index: number;
  edu: EduEntry;
  canRemove: boolean;
  onUpdate: (field: keyof EduEntry, value: string) => void;
  onRemove: () => void;
}): React.JSX.Element {
  const t = useTranslations("onboarding");
  const prefix = `edu-${String(index)}`;

  return (
    <div className="border rounded-lg p-4 space-y-3 relative">
      {canRemove ? (
        <button
          type="button"
          aria-label={t("removeEducationAria")}
          onClick={onRemove}
          className="absolute top-2 end-2 text-muted-foreground hover:text-destructive"
        >
          <Trash2Icon size={14} />
        </button>
      ) : null}

      <div>
        <label htmlFor={`${prefix}-degree`} className="block text-xs font-medium mb-1">{t("degree")}</label>
        <select
          id={`${prefix}-degree`}
          value={edu.degree}
          onChange={(e) => { onUpdate("degree", e.target.value); }}
          className={`${INPUT_CLASS} bg-white`}
        >
          {DEGREES.map((degree) => (
            <option key={degree} value={degree}>{t(`degrees.${degree}`)}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-field`} className="block text-xs font-medium mb-1">{t("fieldOfStudy")}</label>
        <input
          id={`${prefix}-field`}
          value={edu.field}
          onChange={(e) => { onUpdate("field", e.target.value); }}
          placeholder={t("fieldPlaceholder")}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${prefix}-institution`} className="block text-xs font-medium mb-1">{t("institution")}</label>
        <input
          id={`${prefix}-institution`}
          value={edu.institution}
          onChange={(e) => { onUpdate("institution", e.target.value); }}
          placeholder={t("institutionPlaceholder")}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${prefix}-year`} className="block text-xs font-medium mb-1">{t("gradYear")}</label>
        <select
          id={`${prefix}-year`}
          value={edu.year}
          onChange={(e) => { onUpdate("year", e.target.value); }}
          className={`${INPUT_CLASS} bg-white`}
        >
          <option value="">--</option>
          {GRAD_YEARS.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function EducationStep({
  education,
  setEducation,
}: {
  education: EduEntry[];
  setEducation: React.Dispatch<React.SetStateAction<EduEntry[]>>;
}): React.JSX.Element {
  const t = useTranslations("onboarding");

  const updateEducation = (index: number, field: keyof EduEntry, value: string): void => {
    setEducation((prev) =>
      prev.map((entry, idx) => (idx === index ? { ...entry, [field]: value } : entry)),
    );
  };

  return (
    <div className="t-page space-y-4" data-page-id="3">
      {education.map((edu, idx) => (
        <EducationEntryCard
          key={idx}
          index={idx}
          edu={edu}
          canRemove={education.length > 1}
          onUpdate={(field, value) => { updateEducation(idx, field, value); }}
          onRemove={() => { setEducation((prev) => prev.filter((_, i) => i !== idx)); }}
        />
      ))}

      {education.length < 3 ? (
        <button
          type="button"
          onClick={() => {
            setEducation((prev) => [
              ...prev,
              { degree: "Bachelor", field: "", institution: "", year: "" },
            ]);
          }}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <PlusIcon size={14} />
          {t("addDegree")}
        </button>
      ) : null}
    </div>
  );
}

export function SkillsStep({
  keySkills,
  setKeySkills,
  onGenerate,
}: {
  keySkills: string;
  setKeySkills: (value: string) => void;
  onGenerate: () => void;
}): React.JSX.Element {
  const t = useTranslations("onboarding");

  return (
    <div className="t-page space-y-4" data-page-id="4">
      <div>
        <label htmlFor="onboarding-skills" className="block text-sm font-medium mb-1">{t("keySkills")}</label>
        <textarea
          id="onboarding-skills"
          value={keySkills}
          onChange={(e) => { setKeySkills(e.target.value); }}
          rows={2}
          placeholder={t("keySkillsPlaceholder")}
          className={`${INPUT_CLASS} resize-none`}
        />
        <p className="text-xs text-muted-foreground mt-1">{t("keySkillsHint")}</p>
      </div>
      <button
        type="button"
        onClick={onGenerate}
        className="w-full rounded-lg bg-primary text-primary-foreground px-6 py-3 text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
      >
        <FileEditIcon size={16} />
        {t("generateCv")}
      </button>
    </div>
  );
}
