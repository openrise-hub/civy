"use client";

import type React from "react";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BookmarkCheck, Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import type { PersonalInfo } from "@/types/resume";
import {
  instantiatePersonalProfile,
  isPersonalProfileEmpty,
  personalProfilesMatch,
  type PersonalProfile,
} from "@/lib/profile/personal-profile";
import {
  getSavedPersonalProfile,
  saveSavedPersonalProfile,
} from "@/lib/profile/personal-profile-actions";

function useSavedProfileState(
  personal: PersonalInfo,
  updatePersonal: (data: Partial<PersonalInfo>) => void,
  t: ReturnType<typeof useTranslations<"editor.formEditor">>,
) {
  const [saved, setSaved] = useState<PersonalProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    void getSavedPersonalProfile().then((profile) => {
      if (cancelled) return;
      setSaved(profile);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  const applySaved = (): void => {
    if (!saved) return;
    const next = instantiatePersonalProfile(saved);
    updatePersonal({
      fullName: next.fullName,
      jobTitle: next.jobTitle ?? "",
      avatar: next.avatar ?? "",
      details: next.details,
    });
    toastManager.add({ type: "success", title: t("savedProfileApplied") });
  };

  const saveAsDefault = (): void => {
    startTransition(async () => {
      const result = await saveSavedPersonalProfile(personal);
      if (result.error || !result.profile) {
        toastManager.add({ type: "error", title: t("savedProfileError") });
        return;
      }
      setSaved(result.profile);
      toastManager.add({ type: "success", title: t("savedProfileSaved") });
    });
  };

  const matches = personalProfilesMatch(personal, saved);
  return {
    loaded,
    pending,
    isSynced: saved !== null && matches,
    canApply: saved !== null && !matches,
    canSave: !isPersonalProfileEmpty(personal) && !matches,
    applySaved,
    saveAsDefault,
  };
}

export function SavedProfileBar(): React.JSX.Element | null {
  const t = useTranslations("editor.formEditor");
  const personal = useResumeStore((state) => state.resume.personal);
  const updatePersonal = useResumeStore((state) => state.updatePersonal);
  const state = useSavedProfileState(personal, updatePersonal, t);

  if (!state.loaded) return null;

  if (state.isSynced) {
    return (
      <div className="mt-1 flex items-center gap-1.5 border-t border-border pt-2.5 text-xs text-muted-foreground">
        <Check className="size-3.5 text-primary shrink-0" />
        <span>{t("savedProfileMatched")}</span>
      </div>
    );
  }

  if (!state.canApply && !state.canSave) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
      {state.canApply ? (
        <Button type="button" variant="outline" size="xs" onClick={state.applySaved}>
          <Download className="size-3" />
          <span>{t("useSavedProfile")}</span>
        </Button>
      ) : null}
      {state.canSave ? (
        <Button type="button" variant="outline" size="xs" disabled={state.pending} onClick={state.saveAsDefault}>
          <BookmarkCheck className="size-3" />
          <span>{state.pending ? t("savingProfile") : t("saveAsDefaultProfile")}</span>
        </Button>
      ) : null}
    </div>
  );
}
