"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { getAllIndustries } from "@/lib/templates/registry";
import { toastManager } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
import { createOnboardingResume, type OnboardingPayload } from "./actions";
import { PersonalStep, type PersonalStepState } from "./PersonalStep";
import { ExperienceStep, type ExpEntry } from "./ExperienceStep";
import { EducationStep, SkillsStep, type EduEntry } from "./EducationStep";
import {
  buildGeneratedPayload,
  buildLivePreviewResume,
  buildSkippedPayload,
} from "./preview-builder";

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

function GeneratingScreen({ currentTip }: { currentTip: string | undefined }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="min-h-dvh flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-md text-center space-y-5">
        <div className="flex justify-center">
          <ThinkingOrb state="composing" size={64} aria-label="Generating CV" />
        </div>
        <h2 className="font-display text-xl font-bold tracking-tight">{t("generating")}</h2>
        {currentTip ? (
          <div className="rounded-xl border border-border bg-card p-5 text-left">
            <p className="text-sm text-muted-foreground leading-relaxed">{currentTip}</p>
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground">{t("generatingHint")}</p>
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
    <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
      <button
        type="button"
        onClick={onSkip}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        {t("skip")}
      </button>
      <div className="flex gap-2">
        {step > 1 ? (
          <Button variant="outline" size="sm" onClick={onBack}>
            <ChevronLeftIcon className="size-4" />
            {t("back")}
          </Button>
        ) : null}
        {step < TOTAL_STEPS ? (
          <Button size="sm" onClick={onNext} disabled={!canProceed}>
            {t("next")}
            <ChevronRightIcon className="size-4" />
          </Button>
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

function useRotatingTip(active: boolean, tips: string[]): string | undefined {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!active || tips.length === 0) return;
    const interval = setInterval(() => { setIndex((prev) => (prev + 1) % tips.length); }, 4000);
    return () => { clearInterval(interval); };
  }, [active, tips.length]);
  return tips.length > 0 ? tips[index % tips.length] : undefined;
}

function OnboardingTopBar({ step }: { step: number }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="flex items-center justify-between mb-8">
      <Link
        href="/dashboard?skipOnboarding=true"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-4" />
        <span className="inline-flex dark:hidden">
          <CivyHorizontalLockup mode="paper" markClassName="h-4.5 w-auto" textClassName="text-base" />
        </span>
        <span className="hidden dark:inline-flex">
          <CivyHorizontalLockup mode="ink" markClassName="h-4.5 w-auto" textClassName="text-base" />
        </span>
      </Link>
      <span className="text-xs font-medium tabular-nums text-muted-foreground">
        {`${t("step")} ${String(step)} ${t("of")} ${String(TOTAL_STEPS)}`}
      </span>
    </div>
  );
}

function OnboardingHeading({ step }: { step: number }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl font-bold tracking-tight mb-1.5">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      <div className="mt-4 flex gap-1.5">
        {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
          <div
            key={idx}
            className={`h-1 flex-1 rounded-full transition-colors ${idx + 1 <= step ? "bg-primary" : "bg-border"}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function OnboardingPage(): React.JSX.Element {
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

  const previewResume = useMemo(
    () => buildLivePreviewResume({ personal, noExperience, experience, projectDescription, education, keySkills }),
    [personal, noExperience, experience, projectDescription, education, keySkills],
  );

  const submitOnboarding = async (payload: OnboardingPayload): Promise<void> => {
    setGenerating(true);
    const result = await createOnboardingResume(payload);
    setGenerating(false);
    if (result.error) { toastManager.add({ type: "error", title: ta(result.error) || result.error }); return; }
    if (result.editorId) router.push(`/editor/${result.editorId}`);
  };

  if (generating) return <GeneratingScreen currentTip={currentTip} />;

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-[minmax(440px,46%)_1fr]">
      <div className="flex flex-col px-5 py-6 sm:px-8 lg:px-10">
        <OnboardingTopBar step={step} />
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center">
          <OnboardingHeading step={step} />
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="t-page-slide" data-page={step}>
              {step === 1 ? (
                <PersonalStep state={personal} onPatch={(patch) => { setPersonal((prev) => ({ ...prev, ...patch })); }} industries={industries} {...lookups} />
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
      <div className="hidden lg:flex flex-col border-s border-border bg-[var(--civy-desk)] p-8">
        <div className="h-full min-h-[640px] w-full">
          <ResumeThumbnail resume={previewResume} className="h-full w-full" insetPadding={32} />
        </div>
      </div>
    </div>
  );
}
