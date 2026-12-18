import { z } from "zod";
import { getLocaleLabel } from "@/lib/locales";
import { getPrompt, renderPrompt } from "@/lib/ai/prompts";
import type { CareerEntry, CareerMemory } from "@/lib/ledger/ledger-schema";
import { callAndValidate } from "@/lib/ai-client";

export const compiledLedgerCvSchema = z.object({
  summary: z.string().optional(),
  experience: z
    .array(
      z.object({
        title: z.string().min(1),
        organization: z.string().optional().default(""),
        dateStart: z.string().optional().default(""),
        dateEnd: z.string().optional().default(""),
        bullets: z.array(z.string().min(1)).max(8).optional().default([]),
      }),
    )
    .max(10)
    .optional()
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().min(1),
        summary: z.string().optional().default(""),
      }),
    )
    .max(8)
    .optional()
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string().min(1),
        institution: z.string().optional().default(""),
        dateRange: z.string().optional().default(""),
      }),
    )
    .max(6)
    .optional()
    .default([]),
  skills: z.array(z.string().min(1)).max(30).optional().default([]),
});

export type CompiledLedgerCvOutput = z.infer<typeof compiledLedgerCvSchema>;

function formatEntriesBlock(entries: CareerEntry[]): string {
  if (entries.length === 0) return "None logged yet.";
  return entries
    .map((entry) => {
      const header = `[${entry.id}] (${entry.kind}) ${entry.title}${entry.organization ? ` @ ${entry.organization}` : ""}`;
      const dates =
        entry.dateStart || entry.dateEnd
          ? `Dates: ${entry.dateStart || "?"} - ${entry.dateEnd || "Present"}`
          : "";
      const tags = entry.tags.length > 0 ? `Tags: ${entry.tags.join(", ")}` : "";
      const metrics = entry.metrics.length > 0 ? `Metrics: ${entry.metrics.join(" | ")}` : "";
      return [header, dates, entry.baseDescription, tags, metrics].filter(Boolean).join("\n");
    })
    .join("\n---\n");
}

function formatMemoriesBlock(memories: CareerMemory[]): string {
  if (memories.length === 0) return "None logged yet.";
  return memories
    .slice(0, 80)
    .map((mem) => {
      const link = mem.entryId ? `[entry:${mem.entryId}] ` : "";
      const tags = mem.tags.length > 0 ? ` (${mem.tags.join(", ")})` : "";
      return `- ${mem.createdAt.slice(0, 10)} [${mem.source}] ${link}${mem.note}${tags}`;
    })
    .join("\n");
}

export async function compileLedgerCvForRole(input: {
  targetRole: string;
  jobDescription?: string;
  entries: CareerEntry[];
  memories: CareerMemory[];
  locale?: string;
}): Promise<CompiledLedgerCvOutput | null> {
  if (input.entries.length === 0 && input.memories.length === 0) return null;

  const lang = getLocaleLabel(input.locale ?? "en");
  const jdText = input.jobDescription?.trim() ?? "";
  const jobDescriptionBlock = jdText ? `Job Description:\n${jdText}\n` : "";

  const prompt = renderPrompt("compileLedgerCvUser", {
    targetRole: input.targetRole.trim(),
    jobDescriptionBlock,
    entriesBlock: formatEntriesBlock(input.entries),
    memoriesBlock: formatMemoriesBlock(input.memories),
    lang,
  });

  return callAndValidate(
    compiledLedgerCvSchema,
    prompt,
    getPrompt("compileLedgerCvSystem"),
    2200,
    { tier: "heavy" },
  );
}
