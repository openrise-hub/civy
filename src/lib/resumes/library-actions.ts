"use server";

import { getAuthContext } from "@/lib/auth/session";
import type { Section } from "@/types/resume";
import {
  buildCrossCvLibrary,
  type CrossCvLibrary,
  type LibrarySourceResume,
} from "./cross-cv-library";
import { isUuid } from "./defaults";
import { hydrateResumeFromRecord } from "./hydrate";
import { sectionSchema } from "./resume-schema";

function normalizeLibraryRow(row: {
  id: unknown;
  title: unknown;
  updated_at: unknown;
  data: unknown;
}): LibrarySourceResume | null {
  if (typeof row.data !== "object" || row.data === null) return null;
  const id = String(row.id);
  const title = typeof row.title === "string" && row.title.trim().length > 0 ? row.title : "Untitled";
  const hydrated = hydrateResumeFromRecord({
    id,
    title,
    isPublic: false,
    data: row.data as Record<string, unknown>,
    migrateLegacy: true,
  });

  const validSections: Section[] = [];
  for (const section of hydrated.sections) {
    const parsed = sectionSchema.safeParse(section);
    if (parsed.success) {
      validSections.push(parsed.data as Section);
    }
  }

  return {
    id,
    title,
    updatedAt: String(row.updated_at),
    sections: validSections,
  };
}

export async function getCrossCvLibrary(
  excludeResumeId?: string,
): Promise<{ ok: true; library: CrossCvLibrary } | { ok: false; error: "auth" | "failed" }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };

  const baseQuery = auth.supabase
    .from("resumes")
    .select("id, title, updated_at, data")
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(50);

  const { data, error } =
    excludeResumeId && isUuid(excludeResumeId)
      ? await baseQuery.neq("id", excludeResumeId)
      : await baseQuery;

  if (error) {
    console.error("Failed to fetch cross-CV library:", error.message);
    return { ok: false, error: "failed" };
  }

  const resumes: LibrarySourceResume[] = [];
  for (const row of data) {
    const normalized = normalizeLibraryRow(row);
    if (normalized) resumes.push(normalized);
  }

  return { ok: true, library: buildCrossCvLibrary(resumes) };
}
