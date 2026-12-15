"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics/actions";
import { ALL_TEMPLATES, DEFAULT_TEMPLATE, isProTemplate } from "@/constants/limits";
import { resolvePersonalDefaults } from "@/lib/profile/personal-profile-store";
import { createDefaultResumeData, isShareSlug, isUuid } from "./defaults";
import { sanitizePublicResumeData } from "./public-sanitizer";
import {
  evaluatePublicPrivacyGate,
  resolveReviewAccess,
  type ReviewNote,
} from "./share-privacy";
import type { SharePrivacySettings } from "@/types/resume";
import {
  applyTemplateToLatestResume,
  checkResumeQuota,
  cloneJsonData,
  formatResumeValidationError,
  mapFolderJoin,
  type ResumeListItem,
} from "./queries";
import { saveResumeUpdatesSchema } from "./resume-schema";

export interface ResumeData {
  id: string;
  title: string;
  data: Record<string, unknown>;
  is_public: boolean;
  slug: string | null;
}

export interface PublicResumeData {
  id: string;
  title: string;
  data: Record<string, unknown>;
}

function isValidTemplate(value: string): boolean {
  return (ALL_TEMPLATES as readonly string[]).includes(value);
}

export async function getResumes(): Promise<ResumeListItem[]> {
  const auth = await getAuthContext();
  if (!auth.ok) return [];

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("id, title, updated_at, is_public, slug, folder_id, folders(name), data")
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch resumes:", error.message);
    return [];
  }

  return data.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    updated_at: String(row.updated_at),
    is_public: Boolean(row.is_public),
    slug: typeof row.slug === "string" ? row.slug : null,
    folder_id: typeof row.folder_id === "string" ? row.folder_id : null,
    folders: mapFolderJoin(row.folders),
    data:
      typeof row.data === "object" && row.data !== null
        ? (row.data as Record<string, unknown>)
        : null,
  }));
}

export async function getResumeCount(): Promise<number> {
  const auth = await getAuthContext();
  if (!auth.ok) return 0;

  const { count, error } = await auth.supabase
    .from("resumes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id)
    .is("deleted_at", null);

  if (error) return 0;
  return count ?? 0;
}

export type CreateResumeOutcome =
  | { ok: true; id: string }
  | { ok: false; code: "AUTH_REQUIRED" | "LIMIT_REACHED" | "ERROR"; error: string };

export async function createResumeSafe(): Promise<CreateResumeOutcome> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, code: "AUTH_REQUIRED", error: "Unauthorized" };

  const [quota, savedPersonal] = await Promise.all([
    checkResumeQuota(auth.supabase, auth.user.id, 1),
    resolvePersonalDefaults(auth.supabase, auth.user.id),
  ]);
  if (!quota.allowed) {
    return { ok: false, code: "LIMIT_REACHED", error: quota.error };
  }

  const { data, error } = await auth.supabase
    .from("resumes")
    .insert({
      user_id: auth.user.id,
      title: "My First Resume",
      data: createDefaultResumeData(DEFAULT_TEMPLATE, savedPersonal),
    })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to create resume:", error.message);
    return { ok: false, code: "ERROR", error: "Failed to create resume" };
  }

  const newId = String(data.id);
  void trackEvent("create", newId);
  revalidatePath("/dashboard");
  return { ok: true, id: newId };
}

export async function createResume(): Promise<void> {
  const result = await createResumeSafe();
  if (!result.ok) {
    if (result.code === "AUTH_REQUIRED") redirect("/login");
    redirect("/dashboard");
  }
  redirect(`/editor/${result.id}`);
}

export async function tryTemplate(formData: FormData): Promise<void> {
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login");

  const rawTemplate = formData.get("template");
  const template =
    typeof rawTemplate === "string" && isValidTemplate(rawTemplate) ? rawTemplate : DEFAULT_TEMPLATE;

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.isPremium && isProTemplate(template)) {
    redirect("/upgrade?reason=pro_template");
  }

  if (quota.allowed) {
    const savedPersonal = await resolvePersonalDefaults(auth.supabase, auth.user.id);
    const { data, error } = await auth.supabase
      .from("resumes")
      .insert({
        user_id: auth.user.id,
        title: "My First Resume",
        data: createDefaultResumeData(template, savedPersonal),
      })
      .select("id")
      .single();

    if (error) {
      console.error("Failed to apply template:", error.message);
      throw new Error("Could not create resume. Please try again.");
    }
    const newId = String(data.id);
    void trackEvent("create", newId);
    redirect(`/editor/${newId}`);
  }

  const updatedId = await applyTemplateToLatestResume(auth.supabase, auth.user.id, template);
  if (updatedId) redirect(`/editor/${updatedId}`);
}

export async function deleteResume(id: string): Promise<{ error?: string }> {
  if (!isUuid(id)) return { error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase
    .from("resumes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null);

  if (error) {
    console.error("Failed to delete resume:", error.message);
    return { error: "Could not delete resume. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/trash");
  return {};
}

export async function getResume(id: string): Promise<ResumeData | null> {
  if (!isUuid(id)) return null;
  const auth = await getAuthContext();
  if (!auth.ok) return null;

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("id, title, data, is_public, slug")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (error) {
    console.error("Failed to fetch resume:", error.message);
    return null;
  }

  return data;
}

export async function saveResume(
  id: string,
  updates: { title?: string; data?: Record<string, unknown> },
): Promise<{ error?: string }> {
  if (!isUuid(id)) return { error: "Invalid resume ID" };

  const parsed = saveResumeUpdatesSchema.safeParse(updates);
  if (!parsed.success) {
    const firstError = formatResumeValidationError(parsed.error.issues);
    console.warn("saveResume validation failed:", firstError);
    return { error: firstError };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase
    .from("resumes")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    console.error("Failed to save resume:", error.message);
    return { error: "Could not save resume changes. Please try again." };
  }

  return {};
}

export async function duplicateResume(id: string): Promise<{ id?: string; error?: string }> {
  if (!isUuid(id)) return { error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { data: source, error: fetchError } = await auth.supabase
    .from("resumes")
    .select("title, data")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { error: "Resume not found" };

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.allowed) return { error: quota.error };

  const { data: newResume, error: insertError } = await auth.supabase
    .from("resumes")
    .insert({
      user_id: auth.user.id,
      title: `Copy of ${String(source.title)}`,
      data: cloneJsonData(source.data),
    })
    .select("id")
    .single();

  if (insertError) {
    console.error("Failed to duplicate resume:", insertError.message);
    return { error: "Could not duplicate resume. Please try again." };
  }

  const newId = String(newResume.id);
  revalidatePath("/dashboard");
  void trackEvent("duplicate", newId, { sourceId: id });
  return { id: newId };
}

export type PublicResumeAccessResult =
  | { status: "not_found" }
  | { status: "expired"; title: string }
  | { status: "locked"; title: string }
  | {
      status: "ready";
      resume: PublicResumeData;
      reviewMode: boolean;
      reviewNotes: ReviewNote[];
    };

export async function getPublicResumeAccess(input: {
  slug: string;
  unlockCookie?: string | undefined;
  reviewToken?: string | undefined;
}): Promise<PublicResumeAccessResult> {
  if (!isShareSlug(input.slug)) return { status: "not_found" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resumes")
    .select("id, title, data")
    .eq("slug", input.slug)
    .eq("is_public", true)
    .is("deleted_at", null)
    .single();

  if (error) return { status: "not_found" };

  const title = String(data.title);
  const rawData = (data.data ?? {}) as Record<string, unknown>;
  const privacy = (rawData.metadata as { sharePrivacy?: SharePrivacySettings } | undefined)?.sharePrivacy;

  const gated = evaluatePublicPrivacyGate({
    slug: input.slug,
    title,
    privacy,
    unlockCookie: input.unlockCookie,
  });
  if (gated) return gated;

  const { reviewMode, reviewNotes } = resolveReviewAccess(privacy, rawData, input.reviewToken);
  return {
    status: "ready",
    resume: { id: String(data.id), title, data: sanitizePublicResumeData(rawData) },
    reviewMode,
    reviewNotes,
  };
}

export async function getPublicResume(slug: string): Promise<PublicResumeData | null> {
  const access = await getPublicResumeAccess({ slug });
  return access.status === "ready" ? access.resume : null;
}
