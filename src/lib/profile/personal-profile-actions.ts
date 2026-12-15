"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import type { PersonalInfo } from "@/types/resume";
import { instantiatePersonalProfile, type PersonalProfile } from "./personal-profile";
import { loadSavedPersonalProfile, persistPersonalProfile } from "./personal-profile-store";

export async function getSavedPersonalProfile(): Promise<PersonalProfile | null> {
  const auth = await getAuthContext();
  if (!auth.ok) return null;
  return loadSavedPersonalProfile(auth.supabase, auth.user.id);
}

export async function saveSavedPersonalProfile(
  personal: PersonalInfo,
): Promise<{ profile?: PersonalProfile; error?: "auth" | "invalid" }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { error: "auth" };
  const result = await persistPersonalProfile(auth.supabase, auth.user.id, personal);
  if (!result.ok) return { error: "invalid" };
  revalidatePath("/dashboard/settings");
  return { profile: result.profile };
}

export async function getSavedPersonalForApply(): Promise<PersonalInfo | null> {
  const profile = await getSavedPersonalProfile();
  return profile ? instantiatePersonalProfile(profile) : null;
}
