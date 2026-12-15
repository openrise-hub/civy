"use client";

import type React from "react";
import { useEffect, useState } from "react";
import type { useTranslations } from "next-intl";
import { PersonalStep, type PersonalStepState } from "./PersonalStep";
import { ExperienceStep, type ExpEntry } from "./ExperienceStep";
import { EducationStep, SkillsStep, type EduEntry } from "./EducationStep";
import type { OnboardingPreviewLabels } from "./preview-builder";

export const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

async function fetchStringList(url: string): Promise<string[]> {
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const data: unknown = await response.json();
    return Array.isArray(data)
      ? data.filter((entry): entry is string => typeof entry === "string")
      : [];
  } catch {
    return [];
  }
}

export function useOnboardingLookups() {
  const [cities, setCities] = useState<string[]>([]);
  const [citiesLoaded, setCitiesLoaded] = useState(false);
  const [jobTitles, setJobTitles] = useState<string[]>([]);
  const [titlesLoaded, setTitlesLoaded] = useState(false);

  useEffect(() => {
    void fetchStringList("/data/cities.json").then((list) => { setCities(list); setCitiesLoaded(true); });
    void fetchStringList("/data/job-titles.json").then((list) => { setJobTitles(list); setTitlesLoaded(true); });
  }, []);

  return { cities, citiesLoaded, jobTitles, titlesLoaded };
}

export function useRotatingTip(active: boolean, td: ReturnType<typeof useTranslations>): string | undefined {
  const raw: unknown = td.raw("tips");
  const tips = Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active || tips.length === 0) return;
    const interval = setInterval(() => { setIndex((prev) => (prev + 1) % tips.length); }, 4000);
    return () => { clearInterval(interval); };
  }, [active, tips.length]);

  return tips.length > 0 ? tips[index % tips.length] : undefined;
}

export function buildOnboardingPreviewLabels(
  t: ReturnType<typeof useTranslations>,
): OnboardingPreviewLabels {
  const degreeLabel = (deg: string): string => (t.has(`degrees.${deg}`) ? t(`degrees.${deg}`) : deg);
  return {
    present: t("preview.present"),
    untitled: t("preview.untitled"),
    experience: t("preview.experience"),
    roleFallback: t("preview.roleFallback"),
    education: t("preview.education"),
    formatDegreeField: (degree, field) =>
      t("preview.degreeFieldJoin", { degree: degreeLabel(degree), field }),
    formatDegreeOnly: degreeLabel,
    skills: t("preview.skills"),
    targetRoleFallback: t("preview.targetRoleFallback"),
    resumeTitleFallback: t("preview.resumeTitleFallback"),
    nameFallback: t("preview.nameFallback"),
  };
}

export function resolveOnboardingError(
  code: string,
  t: ReturnType<typeof useTranslations>,
  ta: ReturnType<typeof useTranslations>,
): string {
  if (t.has(`errors.${code}`)) return t(`errors.${code}`);
  if (ta.has(code)) return ta(code);
  return code;
}

export function OnboardingStepBody({
  step,
  personal,
  onPatchPersonal,
  industries,
  lookups,
  experience,
  setExperience,
  noExperience,
  setNoExperience,
  projectDescription,
  setProjectDescription,
  education,
  setEducation,
  keySkills,
  setKeySkills,
  onGenerate,
}: {
  step: number;
  personal: PersonalStepState;
  onPatchPersonal: (patch: Partial<PersonalStepState>) => void;
  industries: string[];
  lookups: ReturnType<typeof useOnboardingLookups>;
  experience: ExpEntry[];
  setExperience: React.Dispatch<React.SetStateAction<ExpEntry[]>>;
  noExperience: boolean;
  setNoExperience: (value: boolean) => void;
  projectDescription: string;
  setProjectDescription: (value: string) => void;
  education: EduEntry[];
  setEducation: React.Dispatch<React.SetStateAction<EduEntry[]>>;
  keySkills: string;
  setKeySkills: (value: string) => void;
  onGenerate: () => void;
}): React.JSX.Element {
  return (
    <div className="t-page-slide" data-page={step}>
      {step === 1 ? (
        <PersonalStep state={personal} onPatch={onPatchPersonal} industries={industries} {...lookups} />
      ) : null}
      {step === 2 ? (
        <ExperienceStep
          experience={experience}
          setExperience={setExperience}
          noExperience={noExperience}
          setNoExperience={setNoExperience}
          projectDescription={projectDescription}
          setProjectDescription={setProjectDescription}
          currentMonth={CURRENT_MONTH}
        />
      ) : null}
      {step === 3 ? <EducationStep education={education} setEducation={setEducation} /> : null}
      {step === 4 ? (
        <SkillsStep keySkills={keySkills} setKeySkills={setKeySkills} onGenerate={onGenerate} />
      ) : null}
    </div>
  );
}
