import type { Resume } from "@/types/resume";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";

export const SANDBOX_STORAGE_KEY = "civy:sandbox-resume:v1";

export function loadSandboxResume(): Resume | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as { title?: unknown; data?: Record<string, unknown> };
    if (!record.data) return null;
    return hydrateResumeFromRecord({
      id: "sandbox",
      title: typeof record.title === "string" ? record.title : "Sandbox Resume",
      isPublic: false,
      data: record.data,
      migrateLegacy: true,
    });
  } catch {
    return null;
  }
}

export function saveSandboxResume(resume: Resume): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      SANDBOX_STORAGE_KEY,
      JSON.stringify({
        title: resume.title,
        data: {
          metadata: resume.metadata,
          personal: resume.personal,
          sections: resume.sections,
          ...(resume.coverLetter !== undefined ? { coverLetter: resume.coverLetter } : {}),
        },
      }),
    );
  } catch {
    return;
  }
}

export function clearSandboxResume(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SANDBOX_STORAGE_KEY);
  } catch {
    return;
  }
}
