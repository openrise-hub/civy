"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { getAllIndustries } from "@/lib/templates/registry";
import { toastManager } from "@/components/ui/toast";
import { createOnboardingResume, type OnboardingPayload } from "./actions";
import { PersonalStep, type PersonalStepState } from "./PersonalStep";
import { ExperienceStep, type ExpEntry } from "./ExperienceStep";
import { EducationStep, SkillsStep, type EduEntry } from "./EducationStep";

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
const TOTAL_STEPS = 4;

const INITIAL_PERSONAL: PersonalStepState = {
  fullName: "",
  email: "",
  phone: "",
  linkedin: "",
  website: "",
  industryValue: "",
  industrySearch: "",
  jobTitleValue: "",
  jobTitleSearch: "",
  jobTitleTyped: "",
  locationValue: "",
  locationSearch: "",
  locationTyped: "",
};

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

function resolveField(selected: string, searchText: string, typed?: string): string {
  if (selected) return selected;
  if (typed) return typed;
  return searchText;
}

function getProgressClass(index: number, step: number): string {
  if (index + 1 === step) return "w-8 bg-primary";
  if (index + 1 < step) return "w-2 bg-primary/50";
  return "w-2 bg-muted";
}

interface GeneratedPayloadInput {
  personal: PersonalStepState;
  locale: string;
  noExperience: boolean;
  experience: ExpEntry[];
  projectDescription: string;
  education: EduEntry[];
  keySkills: string;
}

function buildGeneratedPayload({
  personal,
  locale,
  noExperience,
  experience,
  projectDescription,
  education,
  keySkills,
}: GeneratedPayloadInput): OnboardingPayload {
  return {
    fullName: personal.fullName,
    jobTitle: resolveField(personal.jobTitleValue, personal.jobTitleSearch, personal.jobTitleTyped),
    industry: resolveField(personal.industryValue, personal.industrySearch),
    email: personal.email,
    phone: personal.phone,
    location: resolveField(personal.locationValue, personal.locationSearch, personal.locationTyped),
    linkedin: personal.linkedin,
    website: personal.website,
    locale,
    experience: noExperience
      ? []
      : experience
          .filter((entry) => entry.company || entry.title)
          .map((entry) => ({
            company: entry.company,
            title: entry.title,
            startDate: entry.startDate,
            endDate: entry.currentRole ? "Present" : entry.endDate,
            description: entry.description,
          })),
    noExperience,
    projectDescription,
    education: education.filter((entry) => entry.institution || entry.field),
    keySkills,
  };
}

function buildSkippedPayload(fullName: string): OnboardingPayload {
  return {
    fullName: fullName || "Untitled",
    jobTitle: "",
    industry: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
    experience: [],
    noExperience: false,
    projectDescription: "",
    education: [],
    keySkills: "",
    skipAi: true,
  };
}

function GeneratingScreen({ currentTip }: { currentTip: string | undefined }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <div className="w-full max-w-md text-center">
        <ThinkingOrb state="composing" size={64} aria-label="Generating CV" />
        <h2 className="text-xl font-bold mb-4">{t("generating")}</h2>
        {currentTip ? (
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <p className="text-sm text-muted-foreground leading-relaxed">{currentTip}</p>
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground mt-4">{t("generatingHint")}</p>
      </div>
    </div>
  );
}

function OnboardingFooterNav({
  step,
  canProceed,
  onSkip,
  onBack,
  onNext,
}: {
  step: number;
  canProceed: boolean;
  onSkip: () => void;
  onBack: () => void;
  onNext: () => void;
}): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="flex items-center justify-between mt-6 pt-4 border-t">
      <button
        type="button"
        onClick={onSkip}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        {t("skip")}
      </button>
      <div className="flex gap-2">
        {step > 1 ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
          >
            <ChevronLeftIcon size={16} />
            {t("back")}
          </button>
        ) : null}
        {step < TOTAL_STEPS ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!canProceed}
            className="flex items-center gap-1 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {t("next")}
            <ChevronRightIcon size={16} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function isStepReady(
  step: number,
  fullName: string,
  noExperience: boolean,
  experience: ExpEntry[],
): boolean {
  if (step === 1) return fullName.trim().length > 0;
  if (step === 2) {
    return noExperience || experience.some((entry) => entry.company.trim() || entry.title.trim());
  }
  return true;
}

function useOnboardingLookups() {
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

function OnboardingHeader({ step }: { step: number }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold mb-2">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      <div className="flex justify-center gap-2 mb-6">
        {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
          <div key={idx} className={`h-2 rounded-full transition-all ${getProgressClass(idx, step)}`} />
        ))}
      </div>
    </>
  );
}

function useRotatingTip(active: boolean, tips: string[]): string | undefined {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active || tips.length === 0) return;
    const interval = setInterval(() => { setIndex((prev) => (prev + 1) % tips.length); }, 4000);
    return () => { clearInterval(interval); };
  }, [active, tips.length]);
  return tips.length > 0 ? tips[index % tips.length] : undefined;
}

export default function OnboardingPage(): React.JSX.Element {
  const t = useTranslations("onboarding");
  const td = useTranslations("dashboard");
  const ta = useTranslations("ai");
  const locale = useLocale();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [personal, setPersonal] = useState<PersonalStepState>(INITIAL_PERSONAL);
  const lookups = useOnboardingLookups();
  const [experience, setExperience] = useState<ExpEntry[]>([
    { company: "", title: "", startDate: "2022-01", endDate: CURRENT_MONTH, currentRole: true, description: "" },
  ]);
  const [noExperience, setNoExperience] = useState(false);
  const [projectDescription, setProjectDescription] = useState("");
  const [education, setEducation] = useState<EduEntry[]>([
    { degree: "Bachelor", field: "", institution: "", year: "" },
  ]);
  const [keySkills, setKeySkills] = useState("");
  const [generating, setGenerating] = useState(false);

  const industries = useMemo(() => [...getAllIndustries(), "Other"], []);
  const tips = useMemo(() => {
    const raw: unknown = td.raw("tips");
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
  }, [td]);
  const currentTip = useRotatingTip(generating, tips);

  const submitOnboarding = async (payload: OnboardingPayload): Promise<void> => {
    setGenerating(true);
    const result = await createOnboardingResume(payload);
    setGenerating(false);
    if (result.error) { toastManager.add({ type: "error", title: ta(result.error) || result.error }); return; }
    if (result.editorId) router.push(`/editor/${result.editorId}`);
  };

  if (generating) return <GeneratingScreen currentTip={currentTip} />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
      <div className="w-full max-w-lg">
        <OnboardingHeader step={step} />
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-4">
            {`${t("step")} ${String(step)} ${t("of")} ${String(TOTAL_STEPS)}`}
          </p>
          <div className="t-page-slide" data-page={step}>
            {step === 1 ? (
              <PersonalStep
                state={personal}
                onPatch={(patch) => { setPersonal((prev) => ({ ...prev, ...patch })); }}
                industries={industries}
                {...lookups}
              />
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
              <SkillsStep
                keySkills={keySkills}
                setKeySkills={setKeySkills}
                onGenerate={() => {
                  void submitOnboarding(
                    buildGeneratedPayload({ personal, locale, noExperience, experience, projectDescription, education, keySkills }),
                  );
                }}
              />
            ) : null}
          </div>
          <OnboardingFooterNav
            step={step}
            canProceed={isStepReady(step, personal.fullName, noExperience, experience)}
            onSkip={() => { void submitOnboarding(buildSkippedPayload(personal.fullName)); }}
            onBack={() => { setStep((s) => s - 1); }}
            onNext={() => { setStep((s) => s + 1); }}
          />
        </div>
      </div>
    </div>
  );
}
