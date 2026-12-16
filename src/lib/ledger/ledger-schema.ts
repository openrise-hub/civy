import { z } from "zod";
import { ALL_TEMPLATES, DEFAULT_TEMPLATE } from "@/constants/limits";

export const CAREER_ENTRY_KINDS = [
  "role",
  "project",
  "education",
  "skill_group",
  "achievement",
] as const;

export const CAREER_MEMORY_SOURCES = [
  "manual",
  "mcp",
  "import",
  "onboarding",
] as const;

export type CareerEntryKind = (typeof CAREER_ENTRY_KINDS)[number];
export type CareerMemorySource = (typeof CAREER_MEMORY_SOURCES)[number];

const cleanTagArray = z
  .array(z.string().trim().min(1).max(60))
  .max(30)
  .optional()
  .default([]);

const cleanMetricArray = z
  .array(z.string().trim().min(1).max(160))
  .max(20)
  .optional()
  .default([]);

export const careerEntryInputSchema = z.object({
  id: z.uuid().optional(),
  kind: z.enum(CAREER_ENTRY_KINDS),
  title: z.string().trim().min(1).max(160),
  organization: z.string().trim().max(160).optional().default(""),
  dateStart: z.string().trim().max(40).optional().default(""),
  dateEnd: z.string().trim().max(40).optional().default(""),
  baseDescription: z.string().trim().max(6000).optional().default(""),
  tags: cleanTagArray,
  metrics: cleanMetricArray,
});

export type CareerEntryInput = z.infer<typeof careerEntryInputSchema>;

export interface CareerEntry {
  id: string;
  userId: string;
  kind: CareerEntryKind;
  title: string;
  organization: string;
  dateStart: string;
  dateEnd: string;
  baseDescription: string;
  tags: string[];
  metrics: string[];
  createdAt: string;
  updatedAt: string;
}

export const careerMemoryInputSchema = z.object({
  entryId: z.uuid().nullable().optional(),
  note: z.string().trim().min(1).max(4000),
  source: z.enum(CAREER_MEMORY_SOURCES).optional().default("manual"),
  tags: cleanTagArray,
});

export type CareerMemoryInput = z.infer<typeof careerMemoryInputSchema>;

export interface CareerMemory {
  id: string;
  userId: string;
  entryId: string | null;
  note: string;
  source: CareerMemorySource;
  tags: string[];
  createdAt: string;
}

export interface CareerLedger {
  entries: CareerEntry[];
  memories: CareerMemory[];
}

export const compileRoleCvInputSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  jobDescription: z.string().trim().max(15_000).optional().default(""),
  template: z.enum(ALL_TEMPLATES).optional().default(DEFAULT_TEMPLATE),
  locale: z.string().trim().max(16).optional(),
});

export type CompileRoleCvInput = z.infer<typeof compileRoleCvInputSchema>;
