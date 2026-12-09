"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useResumeStore } from "@/stores/useResumeStore";
import { saveResume } from "@/lib/resumes/actions";
import { validateDateRange } from "@/lib/resume-helpers";
import { toastManager } from "@/components/ui/toast";
import { useAriaLive } from "@/components/AriaLiveRegion";
import type { Resume, Section } from "@/types/resume";

const DEBOUNCE_MS = 300_000;

type SaveMode = "auto" | "manual" | "silent";

interface SerializedPayload {
  payload: {
    title: string;
    data: {
      metadata: Resume["metadata"];
      personal: Resume["personal"];
      sections: Resume["sections"];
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
    },
  };
  return { payload, serialized: JSON.stringify(payload) };
}

function findDateRangeError(sections: Section[]): string | null {
  for (const section of sections) {
    for (const item of section.content.items) {
      if (item.type !== "date-range") continue;
      const err = validateDateRange(item.value.startDate, item.value.endDate);
      if (err) return `"${section.title}": ${err}`;
    }
  }
  return null;
}

function notifyToast(
  mode: SaveMode,
  type: "error" | "success" | "info",
  title: string,
  description?: string,
): void {
  if (mode === "silent") return;
  toastManager.add(description ? { type, title, description } : { type, title });
}

function usePersistOnLifecycle(persist: (mode: SaveMode) => Promise<void>): void {
  useEffect(() => {
    const handleVisibilityChange = (): void => {
      if (document.visibilityState === "hidden") {
        void persist("silent");
      }
    };
    const handleBeforeUnload = (): void => {
      void persist("silent");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [persist]);
}

export function useAutoSave(resumeId: string): {
  saveNow: () => Promise<void>;
  isDirty: boolean;
} {
  const t = useTranslations("editor.a11y");
  const resume = useResumeStore((state) => state.resume);
  const announce = useAriaLive((state) => state.announce);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<string>("");
  const isSavingRef = useRef(false);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>("");

  const currentSerialized = useMemo(() => serializeResumePayload(resume).serialized, [resume]);
  const isDirty = currentSerialized !== lastSavedSnapshot;

  const persist = useCallback(
    async (mode: SaveMode) => {
      if (mode !== "manual" && isSavingRef.current) return;

      const latest = useResumeStore.getState().resume;
      const dateError = findDateRangeError(latest.sections);
      if (dateError) {
        notifyToast(mode, "error", "Cannot save", dateError);
        return;
      }

      const { payload, serialized } = serializeResumePayload(latest);
      if (serialized === lastSavedRef.current) {
        if (mode === "manual") notifyToast(mode, "info", "Already saved");
        return;
      }

      isSavingRef.current = true;
      try {
        const result = await saveResume(resumeId, payload);
        if (result.error) {
          notifyToast(mode, "error", "Failed to save", result.error);
          return;
        }
        lastSavedRef.current = serialized;
        setLastSavedSnapshot(serialized);
        const label = mode === "manual" ? t("saved") : t("autosaved");
        announce(label);
        notifyToast(mode, "success", label);
      } catch {
        notifyToast(mode, "error", "Failed to save");
      } finally {
        isSavingRef.current = false;
      }
    },
    [resumeId, announce, t],
  );

  const saveNow = useCallback(async () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    await persist("manual");
  }, [persist]);

  useEffect(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => void persist("auto"), DEBOUNCE_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [resume, persist]);

  usePersistOnLifecycle(persist);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      void persist("silent");
    };
  }, [persist]);

  return { saveNow, isDirty };
}
