import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RESUME_LIMITS } from "@/constants/limits";
import { getAppUrl } from "@/lib/edition";
import { generateSecureShareSlug } from "@/lib/resumes/queries";
import { validateVanitySlug } from "@/lib/resumes/defaults";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { computeResumeReadiness, type ResumeReadiness } from "@/lib/resumes/readiness";
import type { Resume } from "@/types/resume";

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface ResumeSummary {
  resumeId: string;
  title: string;
  template: string;
  isPublic: boolean;
  slug: string | null;
  publicUrl: string | null;
  editorUrl: string;
  updatedAt: string;
  readiness: ResumeReadiness;
}

export function buildUrls(resumeId: string, isPublic: boolean, slug: string | null): {
  editorUrl: string;
  publicUrl: string | null;
} {
  const baseUrl = getAppUrl();
  return {
    editorUrl: `${baseUrl}/editor/${resumeId}`,
    publicUrl: isPublic && slug ? `${baseUrl}/p/${slug}` : null,
  };
}

export function hydrateRow(row: {
  id: unknown;
  title: unknown;
  is_public: unknown;
  data: unknown;
}): Resume {
  return hydrateResumeFromRecord({
    id: String(row.id),
    title: String(row.title),
    isPublic: Boolean(row.is_public),
    data:
      typeof row.data === "object" && row.data !== null
        ? (row.data as Record<string, unknown>)
        : {},
  });
}

export function buildSummary(row: {
  id: unknown;
  title: unknown;
  updated_at?: unknown;
  is_public: unknown;
  slug: unknown;
  data: unknown;
}): ResumeSummary {
  const resumeId = String(row.id);
  const isPublic = Boolean(row.is_public);
  const slug = typeof row.slug === "string" ? row.slug : null;
  const hydrated = hydrateRow(row);
  const { editorUrl, publicUrl } = buildUrls(resumeId, isPublic, slug);
  return {
    resumeId,
    title: hydrated.title,
    template: hydrated.metadata.template,
    isPublic,
    slug,
    publicUrl,
    editorUrl,
    updatedAt: typeof row.updated_at === "string" ? row.updated_at : new Date().toISOString(),
    readiness: computeResumeReadiness(hydrated),
  };
}

export async function ensureResumeQuota(
  admin: SupabaseClient,
  userId: string,
): Promise<ServiceResult<true>> {
  const { count, error: countError } = await admin
    .from("resumes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (countError) return { ok: false, error: "Failed to verify resume quota" };
  if ((count ?? 0) >= RESUME_LIMITS.PRO_MAX_RESUMES) {
    return {
      ok: false,
      error: `Resume limit reached (${RESUME_LIMITS.PRO_MAX_RESUMES} resumes maximum per Pro account).`,
    };
  }
  return { ok: true, data: true };
}

async function resolveUniqueVanitySlug(
  admin: SupabaseClient,
  rawSlug: string,
  excludeResumeId?: string,
): Promise<ServiceResult<string>> {
  const validation = validateVanitySlug(rawSlug);
  if (!validation.ok) return { ok: false, error: validation.error };

  let query = admin.from("resumes").select("id").eq("slug", validation.slug);
  if (excludeResumeId) query = query.neq("id", excludeResumeId);
  const { data: existing, error } = await query.maybeSingle();

  if (error) return { ok: false, error: "Could not verify link availability" };
  if (existing) return { ok: false, error: "This share link is already taken" };
  return { ok: true, data: validation.slug };
}

export async function resolveTargetSlug(
  admin: SupabaseClient,
  isPublic: boolean,
  customSlug: string | undefined,
  prevSlug: string | null,
  excludeResumeId?: string,
): Promise<ServiceResult<string | null>> {
  if (customSlug) return resolveUniqueVanitySlug(admin, customSlug, excludeResumeId);
  if (isPublic && !prevSlug) return { ok: true, data: generateSecureShareSlug() };
  return { ok: true, data: prevSlug };
}
