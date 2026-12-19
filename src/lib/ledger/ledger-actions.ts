"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { trackEvent } from "@/lib/analytics/actions";
import { compileLedgerCvForRole } from "@/lib/ai/ledger-compiler";
import { consumeUserAiCredits, refundUserAiCredits } from "@/lib/ai/quota";
import { getAuthContext } from "@/lib/auth/session";
import { isSupportedLocale } from "@/lib/locales";
import { resolvePersonalDefaults } from "@/lib/profile/personal-profile-store";
import { checkResumeQuota } from "@/lib/resumes/queries";
import { buildCompiledResumeData, type CompiledSectionLabels } from "./ledger-extract";
import {
  compileRoleCvInputSchema,
  type CareerEntry,
  type CareerLedger,
  type CareerMemory,
} from "./ledger-schema";
import {
  insertCareerMemory,
  loadCareerLedger,
  removeCareerEntry,
  removeCareerMemory,
  saveCareerEntry,
  seedEntriesFromResumes,
} from "./ledger-store";

export async function getCareerLedgerAction(): Promise<
  { ok: true; ledger: CareerLedger } | { ok: false; error: "auth" }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const ledger = await loadCareerLedger(auth.supabase, auth.user.id);
  return { ok: true, ledger };
}

export async function saveCareerEntryAction(
  rawInput: unknown,
): Promise<{ ok: true; entry: CareerEntry } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await saveCareerEntry(auth.supabase, auth.user.id, rawInput);
  if (res.ok) revalidatePath("/dashboard/ledger");
  return res;
}

export async function deleteCareerEntryAction(entryId: string): Promise<{ ok: boolean }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false };
  const ok = await removeCareerEntry(auth.supabase, auth.user.id, entryId);
  if (ok) revalidatePath("/dashboard/ledger");
  return { ok };
}

export async function addCareerMemoryAction(
  rawInput: unknown,
): Promise<{ ok: true; memory: CareerMemory } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await insertCareerMemory(auth.supabase, auth.user.id, rawInput);
  if (res.ok) revalidatePath("/dashboard/ledger");
  return res;
}

export async function deleteCareerMemoryAction(memoryId: string): Promise<{ ok: boolean }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false };
  const ok = await removeCareerMemory(auth.supabase, auth.user.id, memoryId);
  if (ok) revalidatePath("/dashboard/ledger");
  return { ok };
}

export async function syncLedgerFromResumesAction(): Promise<
  { ok: true; inserted: number; ledger: CareerLedger } | { ok: false; error: "auth" }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const inserted = await seedEntriesFromResumes(auth.supabase, auth.user.id);
  const ledger = await loadCareerLedger(auth.supabase, auth.user.id);
  revalidatePath("/dashboard/ledger");
  return { ok: true, inserted, ledger };
}

async function resolveCompilerLocale(preferred: string | undefined): Promise<string> {
  if (preferred) return preferred;
  const cookieLocale = (await cookies()).get("NEXT_LOCALE")?.value;
  return isSupportedLocale(cookieLocale) ? cookieLocale : "en";
}

async function loadCompiledSectionLabels(locale: string): Promise<CompiledSectionLabels> {
  const tSec = await getTranslations({ locale, namespace: "ledger.compiledSections" });
  return {
    summary: tSec("summary"),
    experience: tSec("experience"),
    projects: tSec("projects"),
    education: tSec("education"),
    skills: tSec("skills"),
  };
}

export async function compileCvFromLedgerAction(
  rawInput: unknown,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };

  const parsed = compileRoleCvInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidInput" };

  const [quota, ledger, personal] = await Promise.all([
    checkResumeQuota(auth.supabase, auth.user.id, 1),
    loadCareerLedger(auth.supabase, auth.user.id),
    resolvePersonalDefaults(auth.supabase, auth.user.id),
  ]);

  if (!quota.allowed) return { ok: false, error: quota.isPremium ? "limitPro" : "limitFree" };
  if (ledger.entries.length === 0 && ledger.memories.length === 0) {
    return { ok: false, error: "emptyLedger" };
  }

  const resolvedLocale = await resolveCompilerLocale(parsed.data.locale);
  const aiQuota = await consumeUserAiCredits(auth.user.id, "compile-cv");
  if (!aiQuota.allowed) {
    return { ok: false, error: "aiQuotaExceeded" };
  }

  const compiled = await compileLedgerCvForRole({
    targetRole: parsed.data.targetRole,
    jobDescription: parsed.data.jobDescription,
    entries: ledger.entries,
    memories: ledger.memories,
    locale: resolvedLocale,
  });

  if (!compiled) {
    await refundUserAiCredits(auth.user.id, "compile-cv");
    return { ok: false, error: "aiFailed" };
  }

  const labels = await loadCompiledSectionLabels(resolvedLocale);
  const resumeBlob = buildCompiledResumeData(
    compiled,
    personal,
    parsed.data.targetRole,
    parsed.data.template,
    labels,
  );

  const { data, error } = await auth.supabase
    .from("resumes")
    .insert({ user_id: auth.user.id, title: parsed.data.targetRole.slice(0, 100), data: resumeBlob })
    .select("id")
    .single();

  if (error) return { ok: false, error: "saveFailed" };

  const newId = String(data.id);
  void trackEvent("create", newId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ledger");
  return { ok: true, id: newId };
}
