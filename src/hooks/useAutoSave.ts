"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useResumeStore } from "@/stores/useResumeStore";
import { saveResume } from "@/lib/resumes/actions";
import { validateDateRangeKey } from "@/lib/resume-helpers";
import { toastManager } from "@/components/ui/toast";
import { useAriaLive } from "@/components/AriaLiveRegion";
import type { SaveStatus } from "@/contexts/SaveContext";
import type { Resume, Section } from "@/types/resume";

const DEBOUNCE_MS = 2_500;

type SaveMode = "auto" | "manual" | "silent";

interface SerializedPayload {
  payload: {
    title: string;
    data: {
      metadata: Resume["metadata"];
      personal: Resume["personal"];
      sections: Resume["sections"];
      coverLetter?: Resume["coverLetter"];
    };
  };
  serialized: string;
}

function serializeResumePayload(resume: Resume): SerializedPayload {
  const payload = {
    title: resume.title,
    data: {
      metadata: resume.metadata,
      personal: resume.personal,
      sections: resume.sections,
      ...(resume.coverLetter !== undefined ? { coverLetter: resume.coverLetter } : {}),
    },
  };
  return { payload, serialized: JSON.stringify(payload) };
}

function findDateRangeError(sections: Section[], tDate: (key: string) => string): string | null {
  for (const section of sections) {
    for (const item of section.content.items) {
      if (item.type !== "date-range") continue;
      const errKey = validateDateRangeKey(item.value.startDate, item.value.endDate);
      if (errKey) return `"${section.title}": ${tDate(errKey)}`;
    }
  }
  return null;
}

function usePersistOnLifecycle(persist: (mode: SaveMode) => Promise<void>): void {
  useEffect(() => {
    const handleVisibilityChange = (): void => {
      if (document.visibilityState === "hidden") void persist("silent");
    };
    const handleBeforeUnload = (): void => { void persist("silent"); };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [persist]);
}

function resolveSaveStatus(isSaving: boolean, hasError: boolean, isDirty: boolean): SaveStatus {
  if (isSaving) return "saving";
  if (hasError) return "error";
  return isDirty ? "dirty" : "saved";
}

function notifySaveError(mode: SaveMode, title: string, description?: string): void {
  if (mode === "silent") return;
  toastManager.add({ type: "error", title, ...(description ? { description } : {}) });
}

function prepareSaveCandidate(
  resumeId: string,
  lastSaved: string,
  mode: SaveMode,
  alreadySavedLabel: string,
  tDate: (key: string) => string,
): { status: "skip" } | { status: "error"; message: string } | { status: "ready"; data: SerializedPayload } {
  const latest = useResumeStore.getState().resume;
  if (latest.id !== resumeId) return { status: "skip" };
  const dateError = findDateRangeError(latest.sections, tDate);
  if (dateError) return { status: "error", message: dateError };
  const candidate = serializeResumePayload(latest);
  if (candidate.serialized === lastSaved) {
    if (mode === "manual") toastManager.add({ type: "info", title: alreadySavedLabel });
    return { status: "skip" };
  }
  return { status: "ready", data: candidate };
}

export function useAutoSave(resumeId: string): {
  saveNow: () => Promise<void>;
  isDirty: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
} {
  const t = useTranslations("editor.a11y");
  const tDate = useTranslations("editor.dateValidation");
  const resume = useResumeStore((state) => state.resume);
  const announce = useAriaLive((state) => state.announce);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>("");
  const isSavingRef = useRef(false);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const currentSerialized = useMemo(() => serializeResumePayload(resume).serialized, [resume]);

  useEffect(() => {
    if (resume.id === resumeId && lastSavedRef.current === "") {
      lastSavedRef.current = currentSerialized;
      setLastSavedSnapshot(currentSerialized);
    }
  }, [resume.id, resumeId, currentSerialized]);

  const isDirty = lastSavedSnapshot !== "" && currentSerialized !== lastSavedSnapshot;

  const persist = useCallback(
    async (mode: SaveMode) => {
      if (mode !== "manual" && isSavingRef.current) return;
      const prep = prepareSaveCandidate(resumeId, lastSavedRef.current, mode, t("alreadySaved"), tDate);
      if (prep.status === "skip") return;
      if (prep.status === "error") {
        setHasError(true);
        notifySaveError(mode, t("cannotSave"), prep.message);
        return;
      }

      isSavingRef.current = true;
      setIsSaving(true);
      setHasError(false);
      try {
        const result = await saveResume(resumeId, prep.data.payload);
        if (result.error) {
          setHasError(true);
          notifySaveError(mode, t("failedToSave"), result.error);
          return;
        }
        lastSavedRef.current = prep.data.serialized;
        setLastSavedSnapshot(prep.data.serialized);
        setLastSavedAt(new Date());
        const label = mode === "manual" ? t("saved") : t("autosaved");
        announce(label);
        if (mode === "manual") toastManager.add({ type: "success", title: label });
      } catch {
        setHasError(true);
        notifySaveError(mode, t("failedToSave"));
      } finally {
        isSavingRef.current = false;
        setIsSaving(false);
      }
    },
    [resumeId, announce, t, tDate],
  );

  const saveNow = useCallback(async () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    await persist("manual");
  }, [persist]);

  useEffect(() => {
    if (!isDirty) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => { void persist("auto"); }, DEBOUNCE_MS);
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [isDirty, currentSerialized, persist]);

  usePersistOnLifecycle(persist);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      void persist("silent");
    };
  }, [persist]);

  return { saveNow, isDirty, saveStatus: resolveSaveStatus(isSaving, hasError, isDirty), lastSavedAt };
}
