"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics/actions";
import { isCommunityEdition } from "@/lib/edition";
import { DEFAULT_TEMPLATE, isProTemplate } from "@/constants/limits";
import { isUuid } from "./defaults";
import {
  checkResumeQuota,
  cloneJsonData,
  generateSecureShareSlug,
} from "./queries";

export interface DeletedResumeItem {
  id: string;
  title: string;
  deleted_at: string;
}

export interface HistoryEntry {
  id: string;
  version: number;
  data: Record<string, unknown>;
  created_at: string;
}

export async function getDeletedResumes(): Promise<DeletedResumeItem[]> {
  const auth = await getAuthContext();
  if (!auth.ok) return [];

  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("id, title, deleted_at")
    .eq("user_id", auth.user.id)
    .not("deleted_at", "is", null)
    .gte("deleted_at", threeDaysAgo)
    .order("deleted_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch deleted resumes:", error.message);
    return [];
  }

  return data;
}

export async function restoreResume(id: string): Promise<{ error?: string }> {
  if (!isUuid(id)) return { error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.allowed) return { error: quota.error };

  const { error } = await auth.supabase
    .from("resumes")
    .update({ deleted_at: null })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .not("deleted_at", "is", null);

  if (error) {
    console.error("Failed to restore resume:", error.message);
    return { error: "Could not restore resume. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/trash");
  return {};
}

function extractTemplateFromData(data: unknown): string {
  if (typeof data !== "object" || data === null) return DEFAULT_TEMPLATE;
  const record = data as Record<string, unknown>;
  const metadata = record.metadata;
  if (typeof metadata !== "object" || metadata === null) return DEFAULT_TEMPLATE;
  const template = (metadata as Record<string, unknown>).template;
  return typeof template === "string" ? template : DEFAULT_TEMPLATE;
}

async function checkPublishTemplateAccess(
  supabase: Parameters<typeof checkResumeQuota>[0],
  userId: string,
  data: unknown,
): Promise<string | null> {
  if (isCommunityEdition()) return null;
  const template = extractTemplateFromData(data);
  if (!isProTemplate(template)) return null;
  const quota = await checkResumeQuota(supabase, userId, 0);
  if (quota.isPremium) return null;
  return "Upgrade to Pro to publish a resume using a Pro template.";
}

export async function toggleResumeVisibility(
  id: string,
): Promise<{ isPublic: boolean; slug: string | null; error?: string }> {
  if (!isUuid(id)) return { isPublic: false, slug: null, error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { isPublic: false, slug: null, error: auth.error };

  const { data: current, error: fetchError } = await auth.supabase
    .from("resumes")
    .select("is_public, slug, data")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { isPublic: false, slug: null, error: "Resume not found" };

  const currentIsPublic = Boolean(current.is_public);
  const currentSlug = typeof current.slug === "string" ? current.slug : null;
  const newIsPublic = !currentIsPublic;

  if (newIsPublic) {
    const accessError = await checkPublishTemplateAccess(auth.supabase, auth.user.id, current.data);
    if (accessError) {
      return { isPublic: false, slug: currentSlug, error: accessError };
    }
  }

  const slug = newIsPublic && !currentSlug ? generateSecureShareSlug() : currentSlug;

  const { error: updateError } = await auth.supabase
    .from("resumes")
    .update({ is_public: newIsPublic, slug })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null);

  if (updateError) {
    console.error("Failed to toggle visibility:", updateError.message);
    return { isPublic: currentIsPublic, slug: currentSlug, error: "Could not update sharing visibility. Please try again." };
  }

  revalidatePath("/dashboard");
  void trackEvent("toggle_visibility", id, { isPublic: newIsPublic });
  return { isPublic: newIsPublic, slug };
}

export async function regenerateSlug(id: string): Promise<{ slug: string | null; error?: string }> {
  if (!isUuid(id)) return { slug: null, error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { slug: null, error: auth.error };

  const newSlug = generateSecureShareSlug();
  const { error } = await auth.supabase
    .from("resumes")
    .update({ slug: newSlug })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null);

  if (error) {
    console.error("Failed to regenerate slug:", error.message);
    return { slug: null, error: "Could not generate a new share link. Please try again." };
  }
  revalidatePath("/dashboard");
  return { slug: newSlug };
}

export async function getResumeHistory(resumeId: string): Promise<HistoryEntry[]> {
  if (!isUuid(resumeId)) return [];
  const auth = await getAuthContext();
  if (!auth.ok) return [];

  const { data, error } = await auth.supabase
    .from("resume_history")
    .select("id, version, data, created_at")
    .eq("resume_id", resumeId)
    .eq("user_id", auth.user.id)
    .order("version", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Failed to fetch resume history:", error.message);
    return [];
  }

  return data;
}

export async function restoreVersion(
  resumeId: string,
  historyId: string,
): Promise<{ error?: string }> {
  if (!isUuid(resumeId) || !isUuid(historyId)) return { error: "Invalid identifier" };
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { data: snapshot, error: fetchError } = await auth.supabase
    .from("resume_history")
    .select("data")
    .eq("id", historyId)
    .eq("resume_id", resumeId)
    .eq("user_id", auth.user.id)
    .single();

  if (fetchError) return { error: "Version not found" };

  const { error: updateError } = await auth.supabase
    .from("resumes")
    .update({ data: cloneJsonData(snapshot.data) })
    .eq("id", resumeId)
    .eq("user_id", auth.user.id);

  if (updateError) {
    console.error("Failed to restore version:", updateError.message);
    return { error: "Could not restore that version. Please try again." };
  }

  revalidatePath(`/editor/${resumeId}`);
  revalidatePath("/dashboard");
  void trackEvent("restore_version", resumeId, { historyId });
  return {};
}

export async function bulkDuplicateResumes(
  ids: string[],
): Promise<{ error?: string; count?: number }> {
  if (ids.length === 0 || ids.length > 50 || !ids.every(isUuid)) {
    return { error: "Invalid selection" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, ids.length);
  if (!quota.allowed) return { error: quota.error };

  const { data: sources, error: fetchError } = await auth.supabase
    .from("resumes")
    .select("title, data, folder_id")
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .in("id", ids);

  if (fetchError) return { error: "Failed to fetch source resumes" };

  const copies = sources.map((source) => ({
    user_id: auth.user.id,
    title: `Copy of ${String(source.title)}`,
    folder_id: typeof source.folder_id === "string" ? source.folder_id : null,
    data: cloneJsonData(source.data),
  }));

  const { data, error: insertError } = await auth.supabase
    .from("resumes")
    .insert(copies)
    .select("id");

  if (insertError) {
    console.error("Bulk duplicate failed:", insertError.message);
    return { error: "Could not duplicate the selected resumes. Please try again." };
  }

  revalidatePath("/dashboard");
  return { count: data.length };
}

export async function bulkDeleteResumes(
  ids: string[],
): Promise<{ error?: string; count?: number }> {
  if (ids.length === 0 || ids.length > 50 || !ids.every(isUuid)) {
    return { error: "Invalid selection" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { data, error } = await auth.supabase
    .from("resumes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .in("id", ids)
    .select("id");

  if (error) {
    console.error("Bulk delete failed:", error.message);
    return { error: "Could not delete the selected resumes. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/trash");
  return { count: data.length };
}

export async function assignResumeToFolder(
  resumeId: string,
  folderId: string | null,
): Promise<{ error?: string }> {
  if (!isUuid(resumeId)) return { error: "Invalid resume ID" };
  if (folderId !== null && !isUuid(folderId)) return { error: "Invalid folder ID" };

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  if (folderId !== null) {
    const { data: folder, error: folderError } = await auth.supabase
      .from("folders")
      .select("id")
      .eq("id", folderId)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (folderError || !folder) return { error: "Folder not found" };
  }

  const { error } = await auth.supabase
    .from("resumes")
    .update({ folder_id: folderId })
    .eq("id", resumeId)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null);

  if (error) {
    console.error("Failed to assign folder:", error.message);
    return { error: "Could not move resume to that folder. Please try again." };
  }

  revalidatePath("/dashboard");
  return {};
}
