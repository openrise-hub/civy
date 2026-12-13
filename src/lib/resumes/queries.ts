import "server-only";
import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RESUME_LIMITS } from "@/constants/limits";
import { isCommunityEdition } from "@/lib/edition";
import { getProfile } from "@/lib/profile/actions";

const SLUG_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

export type QuotaCheckResult =
  | { allowed: true; isPremium: boolean; currentCount: number; maxResumes: number }
  | { allowed: false; isPremium: boolean; error: string };

export interface ResumeListItem {
  id: string;
  title: string;
  updated_at: string;
  is_public: boolean;
  slug: string | null;
  folder_id?: string | null;
  folders?: { name: string } | null;
  data?: Record<string, unknown> | null;
}

function getQuotaExceededMessage(additionalCount: number): string {
  return additionalCount > 1
    ? `Resume limit reached. Cannot create ${additionalCount} copies.`
    : "Resume limit reached. Please upgrade to Pro.";
}

export async function checkResumeQuota(
  supabase: SupabaseClient,
  userId: string,
  additionalCount = 1,
): Promise<QuotaCheckResult> {
  if (isCommunityEdition()) {
    return {
      allowed: true,
      isPremium: true,
      currentCount: 0,
      maxResumes: RESUME_LIMITS.PRO_MAX_RESUMES,
    };
  }

  const [countResult, profile] = await Promise.all([
    supabase
      .from("resumes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("deleted_at", null),
    getProfile(),
  ]);

  if (countResult.error) {
    return { allowed: false, isPremium: false, error: "Failed to verify resume limit" };
  }

  const currentCount = countResult.count ?? 0;
  const isPremium = profile?.is_premium ?? false;
  const maxResumes = isPremium
    ? RESUME_LIMITS.PRO_MAX_RESUMES
    : RESUME_LIMITS.FREE_MAX_RESUMES;

  if (currentCount + additionalCount > maxResumes) {
    return { allowed: false, isPremium, error: getQuotaExceededMessage(additionalCount) };
  }

  return { allowed: true, isPremium, currentCount, maxResumes };
}

export function generateSecureShareSlug(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let slug = "";
  for (let i = 0; i < length; i++) {
    const byte = bytes[i] ?? 0;
    slug += SLUG_ALPHABET.charAt(byte % SLUG_ALPHABET.length);
  }
  return slug;
}

export function formatResumeValidationError(
  issues: { path: PropertyKey[]; message: string }[],
): string {
  const first = issues[0];
  if (!first) return "Invalid data";

  const field = first.path.map(String).join(".");
  const readable = field
    .replace(/^data\./, "")
    .replace(/sections\.(\d+)/g, "Section $1")
    .replace(/content\.items\.(\d+)/g, "item $1")
    .replace(/personal\.details\.(\d+)/g, "contact $1")
    .replace(/\./g, " -> ");

  return `${readable}: ${first.message}`;
}

export function mapFolderJoin(raw: unknown): { name: string } | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const first = raw[0] as { name?: unknown } | undefined;
    return typeof first?.name === "string" ? { name: first.name } : null;
  }
  const obj = raw as { name?: unknown };
  return typeof obj.name === "string" ? { name: obj.name } : null;
}

export function cloneJsonData(value: unknown): Record<string, unknown> {
  return structuredClone(value) as Record<string, unknown>;
}

export async function applyTemplateToLatestResume(
  supabase: SupabaseClient,
  userId: string,
  template: string,
): Promise<string | null> {
  const { data: existing } = await supabase
    .from("resumes")
    .select("id, data")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  if (!existing || typeof existing.id !== "string") return null;

  const currentData = (existing.data ?? {}) as Record<string, unknown>;
  const currentMetadata = (currentData.metadata ?? {}) as Record<string, unknown>;
  const updatedData = {
    ...currentData,
    metadata: { ...currentMetadata, template },
  };

  const { error } = await supabase
    .from("resumes")
    .update({ data: updatedData })
    .eq("id", existing.id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  return existing.id;
}
