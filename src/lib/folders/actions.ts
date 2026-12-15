"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { RESUME_LIMITS } from "@/constants/limits";
import { getAuthContext } from "@/lib/auth/session";
import { isCommunityEdition } from "@/lib/edition";
import { getProfile } from "@/lib/profile/actions";
import { isUuid } from "@/lib/resumes/defaults";

export interface Folder {
  id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
}

function validateFolderName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= 100 ? trimmed : null;
}

export async function getFolders(): Promise<Folder[]> {
  const auth = await getAuthContext();
  if (!auth.ok) return [];

  const { data, error } = await auth.supabase
    .from("folders")
    .select("id, name, color, created_at, updated_at")
    .eq("user_id", auth.user.id)
    .order("name", { ascending: true });

  if (error) {
    console.error("Failed to fetch folders:", error.message);
    return [];
  }

  return data;
}

async function checkFolderQuota(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  if (isCommunityEdition()) return null;

  const [countResult, profile] = await Promise.all([
    supabase
      .from("folders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    getProfile(),
  ]);

  const maxFolders = profile?.is_premium
    ? RESUME_LIMITS.PRO_MAX_FOLDERS
    : RESUME_LIMITS.FREE_MAX_FOLDERS;

  if ((countResult.count ?? 0) >= maxFolders) {
    return `Folder limit reached. Maximum ${maxFolders} allowed for your plan.`;
  }
  return null;
}

export async function createFolder(
  name: string,
  color: string | null = null,
): Promise<{ error?: string; id?: string }> {
  const trimmed = validateFolderName(name);
  if (!trimmed) {
    return { error: "Folder name must be between 1 and 100 characters" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const quotaError = await checkFolderQuota(auth.supabase, auth.user.id);
  if (quotaError) return { error: quotaError };

  const { data, error } = await auth.supabase
    .from("folders")
    .insert({ user_id: auth.user.id, name: trimmed, color })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to create folder:", error.message);
    return { error: "Could not create folder. Please try again." };
  }

  revalidatePath("/dashboard");
  return { id: String(data.id) };
}

export async function updateFolder(
  id: string,
  name: string,
  color?: string | null,
): Promise<{ error?: string }> {
  if (!isUuid(id)) return { error: "Invalid folder ID" };
  const trimmed = validateFolderName(name);
  if (!trimmed) {
    return { error: "Folder name must be between 1 and 100 characters" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const updates: { name: string; color?: string | null } = { name: trimmed };
  if (color !== undefined) {
    updates.color = color;
  }

  const { error } = await auth.supabase
    .from("folders")
    .update(updates)
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    console.error("Failed to update folder:", error.message);
    return { error: "Could not update folder. Please try again." };
  }

  revalidatePath("/dashboard");
  return {};
}

export async function deleteFolder(id: string): Promise<{ error?: string }> {
  if (!isUuid(id)) return { error: "Invalid folder ID" };

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase
    .from("folders")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    console.error("Failed to delete folder:", error.message);
    return { error: "Could not delete folder. Please try again." };
  }

  revalidatePath("/dashboard");
  return {};
}
