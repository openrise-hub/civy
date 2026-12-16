import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthContext } from "@/lib/auth/session";

async function fetchUserExportData(supabase: SupabaseClient, userId: string): Promise<{
  ok: true;
  profile: unknown;
  resumes: unknown[];
  resumeHistory: unknown[];
  events: unknown[];
  careerEntries: unknown[];
  careerMemories: unknown[];
} | { ok: false }> {
  const [profileRes, resumesRes, historyRes, eventsRes, entriesRes, memoriesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, is_premium, premium_tier, premium_until, locale, theme, personal_profile, updated_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("resumes")
      .select("id, title, slug, data, is_public, version, created_at, updated_at, deleted_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("resume_history")
      .select("id, resume_id, data, version, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("resume_events")
      .select("id, resume_id, event_type, metadata, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("career_entries")
      .select("id, kind, title, organization, date_start, date_end, base_description, tags, metrics, created_at, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("career_memories")
      .select("id, entry_id, note, source, tags, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  if (
    profileRes.error ||
    resumesRes.error ||
    historyRes.error ||
    eventsRes.error ||
    entriesRes.error ||
    memoriesRes.error
  ) {
    console.error("GDPR export query failed:", {
      profileError: profileRes.error,
      resumesError: resumesRes.error,
      historyError: historyRes.error,
      eventsError: eventsRes.error,
      entriesError: entriesRes.error,
      memoriesError: memoriesRes.error,
    });
    return { ok: false };
  }

  return {
    ok: true,
    profile: profileRes.data ?? null,
    resumes: resumesRes.data,
    resumeHistory: historyRes.data,
    events: eventsRes.data,
    careerEntries: entriesRes.data,
    careerMemories: memoriesRes.data,
  };
}

export async function GET(): Promise<NextResponse> {
  const auth = await getAuthContext();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const fetched = await fetchUserExportData(auth.supabase, auth.user.id);
  if (!fetched.ok) {
    return NextResponse.json({ error: "Failed to export user data" }, { status: 500 });
  }

  const rawDisplayName: unknown = auth.user.user_metadata.display_name;
  const exportData = {
    exportedAt: new Date().toISOString(),
    user: {
      id: auth.user.id,
      email: auth.user.email ?? null,
      displayName: typeof rawDisplayName === "string" ? rawDisplayName : null,
      createdAt: auth.user.created_at,
    },
    profile: fetched.profile,
    resumes: fetched.resumes,
    resumeHistory: fetched.resumeHistory,
    events: fetched.events,
    careerEntries: fetched.careerEntries,
    careerMemories: fetched.careerMemories,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="civy-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
