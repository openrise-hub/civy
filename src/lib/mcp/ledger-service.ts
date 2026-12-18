import "server-only";
import { revalidatePath } from "next/cache";
import { compileLedgerCvForRole } from "@/lib/ai/ledger-compiler";
import { consumeUserAiCredits, refundUserAiCredits } from "@/lib/ai/quota";
import { buildCompiledResumeData } from "@/lib/ledger/ledger-extract";
import {
  compileRoleCvInputSchema,
  type CareerEntry,
  type CareerMemory,
} from "@/lib/ledger/ledger-schema";
import {
  insertCareerMemory,
  loadCareerLedger,
} from "@/lib/ledger/ledger-store";
import { resolvePersonalDefaults } from "@/lib/profile/personal-profile-store";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildUrls, ensureResumeQuota, type ServiceResult } from "./resume-queries";

export async function listCareerLedgerForMcp(userId: string): Promise<
  ServiceResult<{
    entriesCount: number;
    memoriesCount: number;
    entries: CareerEntry[];
    memories: CareerMemory[];
  }>
> {
  const admin = createAdminClient();
  const ledger = await loadCareerLedger(admin, userId);
  return {
    ok: true,
    data: {
      entriesCount: ledger.entries.length,
      memoriesCount: ledger.memories.length,
      entries: ledger.entries,
      memories: ledger.memories,
    },
  };
}

export async function logCareerMilestoneForMcp(
  userId: string,
  input: { note: string; entryId?: string | undefined; tags?: string[] | undefined },
): Promise<ServiceResult<{ memory: CareerMemory }>> {
  const admin = createAdminClient();
  const result = await insertCareerMemory(admin, userId, {
    note: input.note,
    entryId: input.entryId ?? null,
    source: "mcp",
    tags: input.tags ?? [],
  });
  if (!result.ok) {
    return { ok: false, error: "Could not save milestone. Check note length and linked entryId." };
  }
  revalidatePath("/dashboard/ledger");
  return { ok: true, data: { memory: result.memory } };
}

export async function compileCvForRoleForMcp(
  userId: string,
  rawInput: unknown,
): Promise<ServiceResult<{ resumeId: string; title: string; template: string; editorUrl: string }>> {
  const parsed = compileRoleCvInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid targetRole, jobDescription, or template." };
  }

  const admin = createAdminClient();
  const quota = await ensureResumeQuota(admin, userId);
  if (!quota.ok) return quota;

  const [ledger, personal] = await Promise.all([
    loadCareerLedger(admin, userId),
    resolvePersonalDefaults(admin, userId),
  ]);

  if (ledger.entries.length === 0 && ledger.memories.length === 0) {
    return {
      ok: false,
      error: "Career ledger is empty. Add entries or call log_career_milestone first.",
    };
  }

  const aiQuota = await consumeUserAiCredits(userId, "compile-cv");
  if (!aiQuota.allowed) {
    return {
      ok: false,
      error: "Monthly AI credits exhausted. Upgrade or wait until the next billing cycle.",
    };
  }

  const compiled = await compileLedgerCvForRole({
    targetRole: parsed.data.targetRole,
    jobDescription: parsed.data.jobDescription,
    entries: ledger.entries,
    memories: ledger.memories,
    ...(parsed.data.locale ? { locale: parsed.data.locale } : {}),
  });

  if (!compiled) {
    await refundUserAiCredits(userId, "compile-cv");
    return { ok: false, error: "Failed to compile tailored resume from career ledger." };
  }

  const resumeBlob = buildCompiledResumeData(
    compiled,
    personal,
    parsed.data.targetRole,
    parsed.data.template,
  );
  const title = parsed.data.targetRole.slice(0, 100);

  const { data, error } = await admin
    .from("resumes")
    .insert({ user_id: userId, title, data: resumeBlob })
    .select("id")
    .single();

  if (error) return { ok: false, error: "Failed to save compiled resume." };

  const resumeId = String(data.id);
  const { editorUrl } = buildUrls(resumeId, false, null);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/ledger");
  return { ok: true, data: { resumeId, title, template: parsed.data.template, editorUrl } };
}
