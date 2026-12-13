"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { isCommunityEdition } from "@/lib/edition";
import { getProfile } from "@/lib/profile/actions";
import { isUuid } from "@/lib/resumes/defaults";
import type { Resume } from "@/types/resume";

export interface CustomTemplate {
  id: string;
  user_id: string;
  name: string;
  metadata: Resume["metadata"];
  created_at: string;
  updated_at: string;
}

export async function getCustomTemplates(): Promise<CustomTemplate[]> {
  const auth = await getAuthContext();
  if (!auth.ok) throw new Error("Unauthorized");

  const { data, error } = await auth.supabase
    .from("custom_templates")
    .select("id, user_id, name, metadata, created_at, updated_at")
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching custom templates:", error);
    throw new Error("Failed to fetch custom templates");
  }

  return data;
}

async function checkTemplateQuota(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  if (isCommunityEdition()) return null;
  const profile = await getProfile();
  const isPremium = profile?.is_premium ?? false;
  const limit = isPremium ? 50 : 2;

  const { count, error } = await supabase
    .from("custom_templates")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (error) {
    console.error("Error checking template limits:", error);
    return "Failed to check template limits.";
  }

  if (count !== null && count >= limit) {
    return isPremium ? "LIMIT_PRO" : "LIMIT_FREE";
  }
  return null;
}

export async function saveCustomTemplate(
  name: string,
  metadata: Resume["metadata"],
): Promise<{ data?: CustomTemplate; error?: string }> {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100) {
    return { error: "Template name must be between 1 and 100 characters." };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: "Unauthorized" };

  const quotaError = await checkTemplateQuota(auth.supabase, auth.user.id);
  if (quotaError) return { error: quotaError };

  const { data, error } = await auth.supabase
    .from("custom_templates")
    .insert({ user_id: auth.user.id, name: trimmed, metadata })
    .select("id, user_id, name, metadata, created_at, updated_at")
    .single();

  if (error) {
    console.error("Error saving custom template:", error);
    return { error: "Failed to save custom template." };
  }

  revalidatePath("/");
  return { data };
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  if (!isUuid(id)) throw new Error("Invalid template ID");

  const auth = await getAuthContext();
  if (!auth.ok) throw new Error("Unauthorized");

  const { error } = await auth.supabase
    .from("custom_templates")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    console.error("Error deleting custom template:", error);
    throw new Error("Failed to delete custom template");
  }

  revalidatePath("/dashboard");
}
