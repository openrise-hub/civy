"use server";

import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/session";
import { isUuid } from "@/lib/resumes/defaults";

export type EventType =
  | "create"
  | "duplicate"
  | "toggle_visibility"
  | "download"
  | "view"
  | "restore_version";

export interface ResumeAnalytics {
  resumeId: string;
  views: number;
  downloads: number;
}

export interface AnalyticsSummary {
  totalViews: number;
  totalDownloads: number;
  resumes: ResumeAnalytics[];
}

export async function trackEvent(
  eventType: EventType,
  resumeId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  if (!isUuid(resumeId)) return;

  try {
    const auth = await getAuthContext();
    if (!auth.ok) return;

    const { error } = await auth.supabase.from("resume_events").insert({
      event_type: eventType,
      resume_id: resumeId,
      user_id: auth.user.id,
      metadata: metadata ?? {},
    });

    if (error) {
      console.error("Failed to insert event:", error.message);
    }
  } catch (error) {
    console.error("Failed to track event:", error);
  }
}

export async function trackPublicView(
  resumeId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  if (!isUuid(resumeId)) return;

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("resume_events").insert({
      event_type: "view",
      resume_id: resumeId,
      metadata: metadata ?? {},
    });

    if (error) {
      console.error("Failed to insert public view:", error.message);
    }
  } catch (error) {
    console.error("Failed to track public view:", error);
  }
}

export async function getResumeStats(resumeId: string): Promise<Record<string, number>> {
  if (!isUuid(resumeId)) return {};

  try {
    const auth = await getAuthContext();
    if (!auth.ok) return {};

    const { data, error } = await auth.supabase
      .from("resume_events")
      .select("event_type")
      .eq("resume_id", resumeId)
      .eq("user_id", auth.user.id);

    if (error) return {};

    const stats: Record<string, number> = {};
    for (const row of data) {
      if (typeof row.event_type === "string") {
        stats[row.event_type] = (stats[row.event_type] ?? 0) + 1;
      }
    }

    return stats;
  } catch (error) {
    console.error("Failed to get resume stats:", error);
    return {};
  }
}

export async function getAllResumeViewCounts(): Promise<Record<string, number>> {
  try {
    const auth = await getAuthContext();
    if (!auth.ok) return {};

    const { data, error } = await auth.supabase
      .from("resume_events")
      .select("resume_id")
      .eq("user_id", auth.user.id)
      .eq("event_type", "view");

    if (error) return {};

    const counts: Record<string, number> = {};
    for (const row of data) {
      if (typeof row.resume_id === "string") {
        counts[row.resume_id] = (counts[row.resume_id] ?? 0) + 1;
      }
    }

    return counts;
  } catch (error) {
    console.error("Failed to get view counts:", error);
    return {};
  }
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const empty: AnalyticsSummary = { totalViews: 0, totalDownloads: 0, resumes: [] };

  try {
    const auth = await getAuthContext();
    if (!auth.ok) return empty;

    const { data, error } = await auth.supabase
      .from("resume_events")
      .select("resume_id, event_type")
      .eq("user_id", auth.user.id)
      .in("event_type", ["view", "download"]);

    if (error) return empty;

    const map = new Map<string, { views: number; downloads: number }>();
    let totalViews = 0;
    let totalDownloads = 0;

    for (const row of data) {
      if (typeof row.resume_id !== "string") continue;
      const entry = map.get(row.resume_id) ?? { views: 0, downloads: 0 };

      if (row.event_type === "view") {
        entry.views += 1;
        totalViews += 1;
      } else if (row.event_type === "download") {
        entry.downloads += 1;
        totalDownloads += 1;
      }

      map.set(row.resume_id, entry);
    }

    const resumes: ResumeAnalytics[] = Array.from(map.entries())
      .map(([resumeId, stats]) => ({ resumeId, ...stats }))
      .sort((a, b) => b.views - a.views);

    return { totalViews, totalDownloads, resumes };
  } catch (error) {
    console.error("Failed to get analytics summary:", error);
    return empty;
  }
}
