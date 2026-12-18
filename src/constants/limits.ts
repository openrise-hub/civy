export const RESUME_LIMITS = {
  MAX_SECTIONS: 20,
  MAX_ITEMS_PER_SECTION: 50,
  MAX_PERSONAL_DETAILS: 10,

  MAX_FULL_NAME: 100,
  MAX_JOB_TITLE: 100,
  MAX_SECTION_TITLE: 300,
  MAX_TEXT_FIELD: 3000,
  MAX_TOTAL_CONTENT: 30000,

  FREE_MAX_RESUMES: 1,
  PRO_MAX_RESUMES: 50,
  FREE_MAX_FOLDERS: 1,
  PRO_MAX_FOLDERS: 25,

  MIN_SAVE_INTERVAL_MS: 2000,
} as const;

export const AI_QUOTA_LIMITS = {
  FREE_MONTHLY_CREDITS: 15,
  PRO_MONTHLY_CREDITS: 400,
  FREE_PUBLIC_QA_MONTHLY: 25,
  PRO_PUBLIC_QA_MONTHLY: 500,
} as const;

export const AI_ACTION_COSTS: Readonly<Record<string, number>> = {
  "improve-text": 1,
  "improve-summary": 1,
  "suggest-skills": 1,
  "improve-section": 2,
  interrogate: 2,
  "ats-analysis": 3,
  "cover-letter": 3,
  "generate-resume": 3,
  "compile-cv": 3,
};

export function resolveAiActionCost(routeKey: string): number {
  return AI_ACTION_COSTS[routeKey] ?? 1;
}

export const FREE_TEMPLATES = [
  "carbon",
  "modern",
  "classic",
  "minimal",
  "professional",
  "compact",
  "teal",
  "warm",
  "academic",
] as const;

export const PRO_TEMPLATES = [
  "swiss",
  "slate-sidebar",
  "emerald-atlas",
  "vanguard-banner",
  "cobalt-banner",
  "nordic-rail",
  "chrono-line",
  "monolith-mono",
  "boardroom",
  "atelier",
  "clinical",
  "creative",
  "executive",
  "dark",
] as const;

export const ALL_TEMPLATES = [...FREE_TEMPLATES, ...PRO_TEMPLATES] as const;

export type FreeTemplate = (typeof FREE_TEMPLATES)[number];
export type ProTemplate = (typeof PRO_TEMPLATES)[number];
export type Template = (typeof ALL_TEMPLATES)[number];

export const DEFAULT_TEMPLATE: Template = "carbon";

const PRO_TEMPLATE_SET = new Set<string>(PRO_TEMPLATES);

export function isProTemplate(templateName: string | undefined): boolean {
  if (!templateName) return false;
  return PRO_TEMPLATE_SET.has(templateName.toLowerCase());
}
