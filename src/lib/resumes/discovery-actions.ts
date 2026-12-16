"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { isCommunityEdition } from "@/lib/edition";
import { getProfile } from "@/lib/profile/actions";
import { isUuid } from "@/lib/resumes/defaults";
import {
  normalizeDiscoveryMeta,
  updateDiscoveryInputSchema,
  type DiscoveryMeta,
} from "./discovery-schema";

export interface ShareDiscoveryClientState extends DiscoveryMeta {
  discoverable: boolean;
  canEnableDiscovery: boolean;
}

export async function getShareDiscoveryState(
  resumeId: string,
): Promise<{ ok: true; state: ShareDiscoveryClientState } | { ok: false; error: string }> {
  if (!isUuid(resumeId)) return { ok: false, error: "invalidId" };
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };

  const [resumeRes, profile] = await Promise.all([
    auth.supabase
      .from("resumes")
      .select("discoverable, discovery_meta")
      .eq("id", resumeId)
      .eq("user_id", auth.user.id)
      .is("deleted_at", null)
      .maybeSingle(),
    getProfile(),
  ]);

  if (resumeRes.error || !resumeRes.data) {
    return { ok: false, error: "notFound" };
  }

  const row = resumeRes.data as { discoverable?: boolean | null; discovery_meta?: unknown };
  const canEnableDiscovery = isCommunityEdition() || Boolean(profile?.is_premium);

  return {
    ok: true,
    state: {
      ...normalizeDiscoveryMeta(row.discovery_meta),
      discoverable: Boolean(row.discoverable),
      canEnableDiscovery,
    },
  };
}

async function saveDiscoveryColumns(params: {
  supabase: Awaited<ReturnType<typeof getAuthContext>> & { ok: true } extends infer T
    ? T extends { supabase: infer S }
      ? S
      : never
    : never;
  userId: string;
  resumeId: string;
  discoverable: boolean;
  meta: DiscoveryMeta;
}): Promise<{ ok: true; slug: string | null } | { ok: false; error: string }> {
  const { supabase, userId, resumeId, discoverable, meta } = params;
  const { data: existing, error: fetchError } = await supabase
    .from("resumes")
    .select("slug")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (fetchError || !existing) return { ok: false, error: "notFound" };

  const { error: updateError } = await supabase
    .from("resumes")
    .update({ discoverable, discovery_meta: meta })
    .eq("id", resumeId)
    .eq("user_id", userId);

  if (updateError) return { ok: false, error: "saveFailed" };
  const rawSlug = (existing as { slug?: unknown }).slug;
  return { ok: true, slug: typeof rawSlug === "string" && rawSlug.length > 0 ? rawSlug : null };
}

export async function updateShareDiscoveryAction(
  resumeId: string,
  rawInput: unknown,
): Promise<{ ok: true; state: ShareDiscoveryClientState } | { ok: false; error: string }> {
  if (!isUuid(resumeId)) return { ok: false, error: "invalidId" };
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };

  const parsed = updateDiscoveryInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidInput" };

  const profile = await getProfile();
  const canEnableDiscovery = isCommunityEdition() || Boolean(profile?.is_premium);
  if (parsed.data.discoverable && !canEnableDiscovery) {
    return { ok: false, error: "proRequired" };
  }

  const nextMeta = normalizeDiscoveryMeta(parsed.data);
  const saved = await saveDiscoveryColumns({
    supabase: auth.supabase,
    userId: auth.user.id,
    resumeId,
    discoverable: parsed.data.discoverable,
    meta: nextMeta,
  });
  if (!saved.ok) return saved;

  revalidatePath("/talent");
  revalidatePath("/sitemap.xml");
  if (saved.slug) revalidatePath(`/p/${saved.slug}`);

  return {
    ok: true,
    state: { ...nextMeta, discoverable: parsed.data.discoverable, canEnableDiscovery },
  };
}
