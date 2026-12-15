import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PersonalInfo } from "@/types/resume";
import {
  instantiatePersonalProfile,
  isPersonalProfileEmpty,
  normalizePersonalProfile,
  parsePersonalProfile,
  type PersonalProfile,
} from "./personal-profile";

export async function loadSavedPersonalProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonalProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("personal_profile")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const profile = parsePersonalProfile((data as { personal_profile?: unknown }).personal_profile);
  return isPersonalProfileEmpty(profile) ? null : profile;
}

async function loadLatestResumePersonal(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonalProfile | null> {
  const { data, error } = await supabase
    .from("resumes")
    .select("data")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const blob = (data as { data?: { personal?: unknown } }).data;
  const profile = parsePersonalProfile(blob?.personal);
  return isPersonalProfileEmpty(profile) || !profile ? null : normalizePersonalProfile(profile);
}

export async function resolvePersonalDefaults(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonalInfo | null> {
  const saved = await loadSavedPersonalProfile(supabase, userId);
  const source = saved ?? (await loadLatestResumePersonal(supabase, userId));
  return source ? instantiatePersonalProfile(source) : null;
}

export async function persistPersonalProfile(
  supabase: SupabaseClient,
  userId: string,
  personal: PersonalInfo,
): Promise<{ ok: true; profile: PersonalProfile } | { ok: false }> {
  const parsed = parsePersonalProfile(normalizePersonalProfile(personal));
  if (!parsed || isPersonalProfileEmpty(parsed)) return { ok: false };

  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update({ personal_profile: parsed, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .select("id");
  if (updateError) return { ok: false };
  if (updated.length > 0) return { ok: true, profile: parsed };

  const { error: insertError } = await supabase
    .from("profiles")
    .insert({ id: userId, personal_profile: parsed });
  return insertError ? { ok: false } : { ok: true, profile: parsed };
}
