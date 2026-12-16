import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "@/lib/resumes/defaults";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import type { LibrarySourceResume } from "@/lib/resumes/cross-cv-library";
import {
  CAREER_ENTRY_KINDS,
  CAREER_MEMORY_SOURCES,
  type CareerEntry,
  type CareerEntryInput,
  type CareerEntryKind,
  type CareerLedger,
  type CareerMemory,
  type CareerMemorySource,
  careerEntryInputSchema,
  careerMemoryInputSchema,
} from "./ledger-schema";
import { careerEntryDedupeKey, extractLedgerEntriesFromResumes } from "./ledger-extract";

function toStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function resolveEntryKind(raw: unknown): CareerEntryKind {
  if (typeof raw === "string" && (CAREER_ENTRY_KINDS as readonly string[]).includes(raw)) {
    return raw as CareerEntryKind;
  }
  return "role";
}

function resolveMemorySource(raw: unknown): CareerMemorySource {
  if (typeof raw === "string" && (CAREER_MEMORY_SOURCES as readonly string[]).includes(raw)) {
    return raw as CareerMemorySource;
  }
  return "manual";
}

function mapEntryRow(row: Record<string, unknown>): CareerEntry {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    kind: resolveEntryKind(row.kind),
    title: typeof row.title === "string" ? row.title : "",
    organization: typeof row.organization === "string" ? row.organization : "",
    dateStart: typeof row.date_start === "string" ? row.date_start : "",
    dateEnd: typeof row.date_end === "string" ? row.date_end : "",
    baseDescription: typeof row.base_description === "string" ? row.base_description : "",
    tags: toStringArray(row.tags),
    metrics: toStringArray(row.metrics),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMemoryRow(row: Record<string, unknown>): CareerMemory {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    entryId: typeof row.entry_id === "string" ? row.entry_id : null,
    note: typeof row.note === "string" ? row.note : "",
    source: resolveMemorySource(row.source),
    tags: toStringArray(row.tags),
    createdAt: String(row.created_at),
  };
}

const ENTRY_SELECT =
  "id, user_id, kind, title, organization, date_start, date_end, base_description, tags, metrics, created_at, updated_at";
const MEMORY_SELECT = "id, user_id, entry_id, note, source, tags, created_at";

export async function loadCareerLedger(
  supabase: SupabaseClient,
  userId: string,
): Promise<CareerLedger> {
  const [entriesRes, memoriesRes] = await Promise.all([
    supabase
      .from("career_entries")
      .select(ENTRY_SELECT)
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(200),
    supabase
      .from("career_memories")
      .select(MEMORY_SELECT)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const entries = entriesRes.error
    ? []
    : (entriesRes.data as Record<string, unknown>[]).map(mapEntryRow);
  const memories = memoriesRes.error
    ? []
    : (memoriesRes.data as Record<string, unknown>[]).map(mapMemoryRow);

  return { entries, memories };
}

export async function saveCareerEntry(
  supabase: SupabaseClient,
  userId: string,
  rawInput: unknown,
): Promise<{ ok: true; entry: CareerEntry } | { ok: false; error: string }> {
  const parsed = careerEntryInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidEntry" };

  const input = parsed.data;
  const payload = {
    kind: input.kind,
    title: input.title,
    organization: input.organization,
    date_start: input.dateStart,
    date_end: input.dateEnd,
    base_description: input.baseDescription,
    tags: input.tags,
    metrics: input.metrics,
    updated_at: new Date().toISOString(),
  };

  if (input.id && isUuid(input.id)) {
    const { data, error } = await supabase
      .from("career_entries")
      .update(payload)
      .eq("id", input.id)
      .eq("user_id", userId)
      .select(ENTRY_SELECT)
      .maybeSingle();
    if (error || !data) return { ok: false, error: "saveFailed" };
    return { ok: true, entry: mapEntryRow(data) };
  }

  const { data, error } = await supabase
    .from("career_entries")
    .insert({ user_id: userId, ...payload })
    .select(ENTRY_SELECT)
    .single();
  if (error) return { ok: false, error: "saveFailed" };
  return { ok: true, entry: mapEntryRow(data) };
}

export async function removeCareerEntry(
  supabase: SupabaseClient,
  userId: string,
  entryId: string,
): Promise<boolean> {
  if (!isUuid(entryId)) return false;
  const { error } = await supabase
    .from("career_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", userId);
  return !error;
}

export async function insertCareerMemory(
  supabase: SupabaseClient,
  userId: string,
  rawInput: unknown,
): Promise<{ ok: true; memory: CareerMemory } | { ok: false; error: string }> {
  const parsed = careerMemoryInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidMemory" };

  let linkedEntryId: string | null = null;
  if (parsed.data.entryId && isUuid(parsed.data.entryId)) {
    const { data: owned } = await supabase
      .from("career_entries")
      .select("id")
      .eq("id", parsed.data.entryId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!owned) return { ok: false, error: "entryNotFound" };
    linkedEntryId = parsed.data.entryId;
  }

  const { data, error } = await supabase
    .from("career_memories")
    .insert({
      user_id: userId,
      entry_id: linkedEntryId,
      note: parsed.data.note,
      source: parsed.data.source,
      tags: parsed.data.tags,
    })
    .select(MEMORY_SELECT)
    .single();
  if (error) return { ok: false, error: "saveFailed" };
  return { ok: true, memory: mapMemoryRow(data) };
}

export async function removeCareerMemory(
  supabase: SupabaseClient,
  userId: string,
  memoryId: string,
): Promise<boolean> {
  if (!isUuid(memoryId)) return false;
  const { error } = await supabase
    .from("career_memories")
    .delete()
    .eq("id", memoryId)
    .eq("user_id", userId);
  return !error;
}

export async function seedEntriesBatch(
  supabase: SupabaseClient,
  userId: string,
  candidates: CareerEntryInput[],
): Promise<number> {
  if (candidates.length === 0) return 0;

  const { data: existingRows, error: fetchError } = await supabase
    .from("career_entries")
    .select("kind, title, organization")
    .eq("user_id", userId);
  if (fetchError) return 0;

  const seen = new Set(
    (existingRows as Record<string, unknown>[]).map((row) =>
      careerEntryDedupeKey({
        kind: resolveEntryKind(row.kind),
        title: typeof row.title === "string" ? row.title : "",
        organization: typeof row.organization === "string" ? row.organization : "",
      }),
    ),
  );

  const toInsert: Record<string, unknown>[] = [];
  for (const candidate of candidates) {
    const key = careerEntryDedupeKey(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    toInsert.push({
      user_id: userId,
      kind: candidate.kind,
      title: candidate.title,
      organization: candidate.organization,
      date_start: candidate.dateStart,
      date_end: candidate.dateEnd,
      base_description: candidate.baseDescription,
      tags: candidate.tags,
      metrics: candidate.metrics,
    });
  }

  if (toInsert.length === 0) return 0;
  const { error: insertError } = await supabase.from("career_entries").insert(toInsert);
  return insertError ? 0 : toInsert.length;
}

export async function seedEntriesFromResumes(
  supabase: SupabaseClient,
  userId: string,
): Promise<number> {
  const { data, error } = await supabase
    .from("resumes")
    .select("id, title, updated_at, data")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error || data.length === 0) return 0;

  const sources: LibrarySourceResume[] = [];
  for (const row of data) {
    if (typeof row.data !== "object" || row.data === null) continue;
    const id = String(row.id);
    const title = typeof row.title === "string" && row.title.trim().length > 0 ? row.title : "Resume";
    const hydrated = hydrateResumeFromRecord({
      id,
      title,
      isPublic: false,
      data: row.data as Record<string, unknown>,
      migrateLegacy: true,
    });
    sources.push({ id, title, updatedAt: String(row.updated_at), sections: hydrated.sections });
  }

  return seedEntriesBatch(supabase, userId, extractLedgerEntriesFromResumes(sources));
}
