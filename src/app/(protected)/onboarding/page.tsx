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
import { getSavedPersonalProfile } from "@/lib/profile/personal-profile-actions";
import { createOnboardingResume, type OnboardingPayload } from "./actions";
import type { PersonalStepState } from "./PersonalStep";
import type { ExpEntry } from "./ExperienceStep";
import type { EduEntry } from "./EducationStep";
import {
  buildOnboardingPreviewLabels,
  CURRENT_MONTH,
  OnboardingStepBody,
  resolveOnboardingError,
  useOnboardingLookups,
  useRotatingTip,
} from "./OnboardingStepBody";
import {
  buildGeneratedPayload,
  buildLivePreviewResume,
  buildSkippedPayload,
  mergeSavedProfileIntoOnboarding,
} from "./preview-builder";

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

function GeneratingScreen({ currentTip }: { currentTip: string | undefined }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="min-h-dvh flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-md text-center space-y-5">
        <div className="flex justify-center">
          <ThinkingOrb state="composing" size={64} aria-label={t("generatingAria")} />
        </div>
        <h2 className="font-display text-xl font-bold tracking-tight">{t("generating")}</h2>
        {currentTip ? (
          <div className="rounded-xl border border-border bg-card p-5 text-start">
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
            <ChevronLeftIcon className="size-4 rtl:rotate-180" />
            {t("back")}
          </Button>
        ) : null}
        {step < TOTAL_STEPS ? (
          <Button size="sm" onClick={onNext} disabled={!canProceed}>
            {t("next")}
            <ChevronRightIcon className="size-4 rtl:rotate-180" />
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

function OnboardingTopBar({ step }: { step: number }): React.JSX.Element {
  const t = useTranslations("onboarding");
  return (
    <div className="flex items-center justify-between mb-8">
      <Link
        href="/dashboard?skipOnboarding=true"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" />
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

function OnboardingDesktopPreview({ resume }: { resume: ReturnType<typeof buildLivePreviewResume> }): React.JSX.Element {
  return (
    <div className="hidden lg:flex items-center justify-center border-s border-border bg-[var(--civy-desk)] p-8">
      <div className="w-full max-w-[min(100%,calc((100dvh-4rem)*210/297))] aspect-[210/297]">
        <ResumeThumbnail resume={resume} className="h-full w-full" insetPadding={12} />
      </div>
    </div>
  );
}

function usePrefillOnboardingPersonal(
  setPersonal: React.Dispatch<React.SetStateAction<PersonalStepState>>,
): void {
  useEffect(() => {
    let cancelled = false;
    void getSavedPersonalProfile().then((saved) => {
      if (cancelled || !saved) return;
      setPersonal((prev) => mergeSavedProfileIntoOnboarding(prev, saved));
    });
    return () => { cancelled = true; };
  }, [setPersonal]);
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

  usePrefillOnboardingPersonal(setPersonal);

  const industries = useMemo(() => [...getAllIndustries(), "Other"], []);
  const currentTip = useRotatingTip(generating, td);
  const previewLabels = useMemo(() => buildOnboardingPreviewLabels(t), [t]);

  const previewResume = useMemo(
    () => buildLivePreviewResume({
      personal,
      noExperience,
      experience,
      projectDescription,
      education,
      keySkills,
      labels: previewLabels,
    }),
    [personal, noExperience, experience, projectDescription, education, keySkills, previewLabels],
  );

  const submitOnboarding = async (payload: OnboardingPayload): Promise<void> => {
    setGenerating(true);
    const result = await createOnboardingResume(payload);
    setGenerating(false);
    if (result.error) {
      toastManager.add({ type: "error", title: resolveOnboardingError(result.error, t, ta) });
      return;
    }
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
            <OnboardingStepBody
              step={step}
              personal={personal}
              onPatchPersonal={(patch) => { setPersonal((prev) => ({ ...prev, ...patch })); }}
              industries={industries}
              lookups={lookups}
              experience={experience}
              setExperience={setExperience}
              noExperience={noExperience}
              setNoExperience={setNoExperience}
              projectDescription={projectDescription}
              setProjectDescription={setProjectDescription}
              education={education}
              setEducation={setEducation}
              keySkills={keySkills}
              setKeySkills={setKeySkills}
              onGenerate={() => {
                void submitOnboarding(
                  buildGeneratedPayload({ personal, locale, noExperience, experience, projectDescription, education, keySkills }),
                );
              }}
            />
            <OnboardingFooterNav
              step={step}
              canProceed={isStepReady(step, personal.fullName, noExperience, experience)}
              onSkip={() => { void submitOnboarding(buildSkippedPayload(personal.fullName, t("preview.untitled"))); }}
              onBack={() => { setStep((s) => s - 1); }}
              onNext={() => { setStep((s) => s + 1); }}
            />
          </div>
        </div>
      </div>
      <OnboardingDesktopPreview resume={previewResume} />
    </div>
  );
}
