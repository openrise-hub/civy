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

export interface DailyAnalyticsPoint {
  date: string;
  label: string;
  views: number;
  downloads: number;
}

export interface DimensionCount {
  label: string;
  count: number;
}

export interface AnalyticsSummary {
  totalViews: number;
  totalDownloads: number;
  resumes: ResumeAnalytics[];
  daily: DailyAnalyticsPoint[];
  referrers: DimensionCount[];
  countries: DimensionCount[];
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

function buildEmptyDailyTimeline(days = 14): Map<string, DailyAnalyticsPoint> {
  const map = new Map<string, DailyAnalyticsPoint>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    map.set(key, { date: key, label, views: 0, downloads: 0 });
  }
  return map;
}

function readEventMetaString(meta: unknown, key: string): string | null {
  if (typeof meta !== "object" || meta === null) return null;
  const val = (meta as Record<string, unknown>)[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

function sortDimensionCounts(counts: Map<string, number>, limit = 6): DimensionCount[] {
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

interface AnalyticsAccumulator {
  resumeMap: Map<string, { views: number; downloads: number }>;
  dailyMap: Map<string, DailyAnalyticsPoint>;
  referrerMap: Map<string, number>;
  countryMap: Map<string, number>;
  totalViews: number;
  totalDownloads: number;
}

function recordViewDimensions(acc: AnalyticsAccumulator, metadata: unknown): void {
  const ref = readEventMetaString(metadata, "referrer") ?? "Direct";
  acc.referrerMap.set(ref, (acc.referrerMap.get(ref) ?? 0) + 1);
  const country = readEventMetaString(metadata, "country");
  if (country) acc.countryMap.set(country, (acc.countryMap.get(country) ?? 0) + 1);
}

function accumulateAnalyticsRow(
  acc: AnalyticsAccumulator,
  row: { resume_id: unknown; event_type: unknown; metadata: unknown; created_at: unknown },
): void {
  if (typeof row.resume_id !== "string") return;
  const entry = acc.resumeMap.get(row.resume_id) ?? { views: 0, downloads: 0 };
  const dayKey = typeof row.created_at === "string" ? row.created_at.slice(0, 10) : "";
  const dayBucket = acc.dailyMap.get(dayKey);

  if (row.event_type === "view") {
    entry.views += 1;
    acc.totalViews += 1;
    if (dayBucket) dayBucket.views += 1;
    recordViewDimensions(acc, row.metadata);
  } else if (row.event_type === "download") {
    entry.downloads += 1;
    acc.totalDownloads += 1;
    if (dayBucket) dayBucket.downloads += 1;
  }

  acc.resumeMap.set(row.resume_id, entry);
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const empty: AnalyticsSummary = {
    totalViews: 0,
    totalDownloads: 0,
    resumes: [],
    daily: Array.from(buildEmptyDailyTimeline().values()),
    referrers: [],
    countries: [],
  };

  try {
    const auth = await getAuthContext();
    if (!auth.ok) return empty;

    const { data, error } = await auth.supabase
      .from("resume_events")
      .select("resume_id, event_type, metadata, created_at")
      .eq("user_id", auth.user.id)
      .in("event_type", ["view", "download"]);

    if (error) return empty;

    const acc: AnalyticsAccumulator = {
      resumeMap: new Map(),
      dailyMap: buildEmptyDailyTimeline(),
      referrerMap: new Map(),
      countryMap: new Map(),
      totalViews: 0,
      totalDownloads: 0,
    };

    for (const row of data) {
      accumulateAnalyticsRow(acc, row);
    }

    const resumes: ResumeAnalytics[] = Array.from(acc.resumeMap.entries())
      .map(([resumeId, stats]) => ({ resumeId, ...stats }))
      .sort((a, b) => b.views - a.views);

    return {
      totalViews: acc.totalViews,
      totalDownloads: acc.totalDownloads,
      resumes,
      daily: Array.from(acc.dailyMap.values()),
      referrers: sortDimensionCounts(acc.referrerMap),
      countries: sortDimensionCounts(acc.countryMap),
    };
  } catch (error) {
    console.error("Failed to get analytics summary:", error);
    return empty;
  }
}
