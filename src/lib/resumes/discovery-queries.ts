import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { sanitizeForPublicDiscovery } from "@/lib/resumes/public-sanitizer";
import {
  getUnlockCookieName,
  isShareLinkExpired,
  verifyUnlockCookie,
} from "@/lib/resumes/share-privacy";
import type { Resume, SharePrivacySettings } from "@/types/resume";
import {
  normalizeDiscoveryMeta,
  type AvailabilityStatus,
  type DiscoveryMeta,
  type WorkMode,
} from "./discovery-schema";
import { buildDiscoveryDossierText, extractDiscoverySummary } from "./discovery-format";

interface RawPublicRow {
  id: string;
  title: string | null;
  slug: string | null;
  is_public: boolean | null;
  discoverable?: boolean | null;
  discovery_meta?: unknown;
  updated_at: string | null;
  view_count?: number | null;
  data: Record<string, unknown> | null;
}

export interface DiscoverableProfileRecord {
  id: string;
  slug: string;
  title: string;
  updatedAt: string;
  viewCount: number;
  resume: Resume;
  meta: DiscoveryMeta;
}

export interface PublicTalentCard {
  slug: string;
  fullName: string;
  headline: string;
  roleTags: string[];
  skills: string[];
  locationRegion: string;
  availability: AvailabilityStatus;
  workModes: WorkMode[];
  experienceCount: number;
  updatedAt: string;
}

export interface TalentSearchFilters {
  query?: string | undefined;
  skill?: string | undefined;
  availability?: AvailabilityStatus | "all" | undefined;
  workMode?: WorkMode | "all" | undefined;
  limit?: number | undefined;
}

function readSharePrivacy(data: Record<string, unknown> | null): SharePrivacySettings {
  const metadata = (data?.metadata ?? {}) as { sharePrivacy?: SharePrivacySettings };
  return metadata.sharePrivacy ?? {};
}

function hydrateSafeRecord(row: RawPublicRow): DiscoverableProfileRecord | null {
  if (!row.is_public || typeof row.slug !== "string" || row.slug.length === 0) {
    return null;
  }
  const hydrated = hydrateResumeFromRecord({
    id: row.id,
    title: row.title ?? "Resume",
    isPublic: true,
    data: row.data ?? {},
  });
  return {
    id: row.id,
    slug: row.slug,
    title: hydrated.title,
    updatedAt: row.updated_at ?? hydrated.updatedAt,
    viewCount: row.view_count ?? 0,
    resume: sanitizeForPublicDiscovery(hydrated),
    meta: normalizeDiscoveryMeta(row.discovery_meta),
  };
}

export async function loadDiscoverableProfileBySlug(
  slug: string,
): Promise<DiscoverableProfileRecord | null> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, slug, is_public, discoverable, discovery_meta, updated_at, view_count, data")
    .eq("slug", cleanSlug)
    .eq("is_public", true)
    .eq("discoverable", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as RawPublicRow;
  const privacy = readSharePrivacy(row.data);
  if (privacy.passcodeHash || isShareLinkExpired(privacy.expiresAt)) {
    return null;
  }
  return hydrateSafeRecord(row);
}

export type PublicAskLookupResult =
  | { status: "ok"; dossierText: string; contextVault: string; fullName: string }
  | { status: "not_found" }
  | { status: "locked" }
  | { status: "qa_disabled" };

function isRowLockedOrExpired(
  row: RawPublicRow,
  slug: string,
  cookieMap: { get(name: string): { value: string } | undefined },
): "expired" | "locked" | "open" {
  const privacy = readSharePrivacy(row.data);
  if (isShareLinkExpired(privacy.expiresAt)) return "expired";
  if (privacy.passcodeHash) {
    const cookieValue = cookieMap.get(getUnlockCookieName(slug))?.value;
    if (!verifyUnlockCookie(slug, privacy.passcodeHash, cookieValue)) {
      return "locked";
    }
  }
  return "open";
}

export async function loadPublicResumeForAsk(
  slug: string,
  cookieMap: { get(name: string): { value: string } | undefined },
): Promise<PublicAskLookupResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return { status: "not_found" };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, slug, is_public, discoverable, discovery_meta, updated_at, data")
    .eq("slug", cleanSlug)
    .eq("is_public", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return { status: "not_found" };
  const gate = isRowLockedOrExpired(data, cleanSlug, cookieMap);
  if (gate === "expired") return { status: "not_found" };
  if (gate === "locked") return { status: "locked" };

  const record = hydrateSafeRecord(data);
  if (!record) return { status: "not_found" };
  if (!record.meta.allowAiQa) return { status: "qa_disabled" };

  return {
    status: "ok",
    dossierText: buildDiscoveryDossierText(record.resume, record.meta),
    contextVault: record.meta.contextVault,
    fullName: record.resume.personal.fullName || record.title,
  };
}

function toTalentCard(record: DiscoverableProfileRecord): PublicTalentCard {
  const summary = extractDiscoverySummary(record.resume, record.meta);
  return {
    slug: record.slug,
    fullName: summary.fullName,
    headline: summary.headline,
    roleTags: record.meta.roleTags,
    skills: summary.skills,
    locationRegion: record.meta.locationRegion,
    availability: record.meta.availability,
    workModes: record.meta.workModes,
    experienceCount: summary.experienceCount,
    updatedAt: record.updatedAt,
  };
}

function matchesSkillAndTextFilter(card: PublicTalentCard, filters: TalentSearchFilters): boolean {
  const skillQuery = filters.skill?.trim().toLowerCase() ?? "";
  if (skillQuery.length > 0 && !card.skills.some((s) => s.toLowerCase().includes(skillQuery))) {
    return false;
  }
  const needle = filters.query?.trim().toLowerCase() ?? "";
  if (needle.length === 0) return true;
  const haystack = [
    card.fullName,
    card.headline,
    card.locationRegion,
    ...card.roleTags,
    ...card.skills,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

function matchesFilters(card: PublicTalentCard, filters: TalentSearchFilters): boolean {
  if (filters.availability && filters.availability !== "all" && card.availability !== filters.availability) {
    return false;
  }
  if (filters.workMode && filters.workMode !== "all" && !card.workModes.includes(filters.workMode)) {
    return false;
  }
  return matchesSkillAndTextFilter(card, filters);
}

export async function searchDiscoverableProfiles(
  filters: TalentSearchFilters = {},
): Promise<PublicTalentCard[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("resumes")
      .select("id, title, slug, is_public, discoverable, discovery_meta, updated_at, view_count, data")
      .eq("is_public", true)
      .eq("discoverable", true)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(100);

    if (error || !Array.isArray(data)) return [];
    const maxItems = Math.min(50, Math.max(1, filters.limit ?? 30));

    return (data as RawPublicRow[])
      .filter((row) => {
        const privacy = readSharePrivacy(row.data);
        return !privacy.passcodeHash && !isShareLinkExpired(privacy.expiresAt);
      })
      .map(hydrateSafeRecord)
      .filter((rec): rec is DiscoverableProfileRecord => rec !== null)
      .map(toTalentCard)
      .filter((card) => matchesFilters(card, filters))
      .slice(0, maxItems);
  } catch {
    return [];
  }
}

export async function listDiscoverableSitemapEntries(): Promise<{ slug: string; updatedAt: string }[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("resumes")
      .select("slug, updated_at, data")
      .eq("is_public", true)
      .eq("discoverable", true)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(500);

    if (error || !Array.isArray(data)) return [];
    return (data as { slug: string | null; updated_at: string | null; data: Record<string, unknown> | null }[])
      .filter((row) => {
        if (!row.slug) return false;
        const privacy = readSharePrivacy(row.data);
        return !privacy.passcodeHash && !isShareLinkExpired(privacy.expiresAt);
      })
      .map((row) => ({
        slug: row.slug ?? "",
        updatedAt: row.updated_at ?? new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}
