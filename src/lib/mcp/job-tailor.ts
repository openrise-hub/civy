import "server-only";
import { revalidatePath } from "next/cache";
import { getAppUrl } from "@/lib/edition";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Item, Resume } from "@/types/resume";
import { ensureResumeQuota, hydrateRow, type ServiceResult } from "./resume-queries";
import type { McpTailorResumeInput } from "./schemas";

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "against", "align", "also", "among", "and", "another",
  "any", "are", "around", "because", "been", "before", "being", "below", "between", "both",
  "build", "building", "business", "candidate", "can", "collaborate", "company", "competitive",
  "create", "cross", "current", "day", "deep", "deliver", "demonstrated", "description",
  "design", "develop", "developing", "development", "different", "diverse", "driven", "each",
  "end", "engineer", "engineering", "ensure", "environment", "equal", "etc", "every",
  "excellent", "experience", "experienced", "fast", "for", "from", "full", "functional",
  "good", "great", "grow", "growth", "have", "having", "help", "high", "highly", "ideal",
  "impact", "including", "industry", "innovative", "into", "join", "job", "just", "key",
  "knowledge", "large", "lead", "leading", "learning", "level", "like", "looking", "make",
  "making", "manage", "management", "many", "more", "most", "must", "need", "needs", "new",
  "not", "offer", "office", "one", "only", "opportunity", "order", "organization", "other",
  "our", "out", "over", "own", "part", "partner", "people", "per", "position", "preferred",
  "problem", "problems", "product", "professional", "proven", "provide", "qualifications",
  "quality", "remote", "required", "requirements", "responsibilities", "responsibility", "role",
  "roles", "salary", "scale", "seeking", "senior", "share", "should", "skills", "solid",
  "solutions", "some", "strong", "success", "such", "support", "take", "team", "teams",
  "technical", "technology", "than", "that", "the", "their", "them", "then", "there", "these",
  "they", "this", "those", "through", "time", "together", "tools", "understand", "understanding",
  "use", "using", "various", "very", "want", "way", "well", "what", "when", "where", "which",
  "while", "who", "will", "with", "within", "without", "work", "working", "world", "would",
  "year", "years", "you", "your",
]);

const KNOWN_PHRASES = [
  "machine learning", "deep learning", "distributed systems", "system design",
  "product management", "project management", "data engineering", "data science",
  "cloud architecture", "micro services", "microservices", "tailwind css", "react native",
  "next js", "node js", "rest api", "graphql", "ci cd", "unit testing", "end to end",
  "full stack", "front end", "back end", "user research", "design systems",
  "financial modeling", "risk management", "supply chain", "public speaking",
] as const;

export interface TailorAnalysisResult {
  resumeId: string;
  draftResumeId: string | null;
  draftEditorUrl: string | null;
  suggestedTitle: string;
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  sectionGaps: string[];
}

function normalizeTokenText(raw: string): string {
  return raw.toLowerCase().replace(/[./_-]+/g, " ").replace(/[^a-z0-9+#\s]/g, " ");
}

function collectResumeText(resume: Resume): string {
  const parts: string[] = [resume.personal.fullName, resume.personal.jobTitle ?? ""];
  for (const item of resume.personal.details) parts.push(extractItemWords(item));
  for (const section of resume.sections) {
    if (!section.visible) continue;
    parts.push(section.title);
    for (const item of section.content.items) parts.push(extractItemWords(item));
  }
  return parts.join(" ");
}

function extractItemWords(item: Item): string {
  if (!item.visible) return "";
  if (typeof item.value === "string") return item.value;
  if (item.type === "tags") return `${item.value.name ?? ""} ${item.value.items.join(" ")}`;
  if (item.type === "link") return `${item.value.label} ${item.value.url}`;
  if (item.type === "rating") return item.value.label;
  return "";
}

function extractJobKeywords(jobDescription: string): string[] {
  const normalized = normalizeTokenText(jobDescription);
  const counts = new Map<string, number>();

  for (const phrase of KNOWN_PHRASES) {
    if (normalized.includes(phrase)) counts.set(phrase, 10);
  }

  for (const rawToken of normalized.split(/\s+/)) {
    const token = rawToken.trim();
    if (token.length < 3 || /^\d+$/.test(token) || STOP_WORDS.has(token)) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 30)
    .map(([keyword]) => keyword);
}

function detectSectionGaps(resume: Resume, resumeText: string): string[] {
  const gaps: string[] = [];
  const hasSummary = resume.sections.some((s) => s.visible && /summary|profile|about/i.test(s.title));
  if (!hasSummary) gaps.push("Missing a dedicated Summary section tailored to the role.");

  const hasSkills = resume.sections.some(
    (s) => s.visible && (/skill|tech|competenc/i.test(s.title) || s.content.items.some((i) => i.type === "tags")),
  );
  if (!hasSkills) gaps.push("Missing a structured Skills section for ATS keyword scanning.");

  if (!/\d+%|\$\d+|\d+\+|\b\d+x\b/i.test(resumeText)) {
    gaps.push("No quantified impact metrics found (add numbers, percentages, or scale).");
  }

  const descriptions = resume.sections
    .flatMap((s) => s.content.items)
    .filter((i) => i.type === "description" && typeof i.value === "string");
  if (descriptions.length === 0) {
    gaps.push("Add concrete bullet achievements under your experience or project entries.");
  }
  return gaps;
}

function buildDraftDataClone(rawData: unknown): Record<string, unknown> {
  const cloned = JSON.parse(JSON.stringify(rawData ?? {})) as Record<string, unknown>;
  delete cloned.reviewNotes;
  const meta = cloned.metadata;
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    const { sharePrivacy: _sp, ...restMeta } = meta as Record<string, unknown>;
    cloned.metadata = restMeta;
  }
  return cloned;
}

function buildSuggestedTitle(baseTitle: string, targetRole?: string): string {
  const role = targetRole?.trim();
  const raw = role ? `${baseTitle} (${role})` : `${baseTitle} - Tailored`;
  return raw.slice(0, 100);
}

export async function tailorResumeForJobForMcp(
  userId: string,
  input: McpTailorResumeInput,
): Promise<ServiceResult<TailorAnalysisResult>> {
  const admin = createAdminClient();
  const { data: existing, error: fetchError } = await admin
    .from("resumes")
    .select("id, title, is_public, data")
    .eq("id", input.resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { ok: false, error: "Resume not found" };

  const hydrated = hydrateRow(existing);
  const rawResumeText = collectResumeText(hydrated);
  const normalizedResume = ` ${normalizeTokenText(rawResumeText)} `;
  const keywords = extractJobKeywords(input.jobDescription);
  const matchedKeywords = keywords.filter((kw) => normalizedResume.includes(` ${kw} `));
  const missingKeywords = keywords.filter((kw) => !normalizedResume.includes(` ${kw} `));
  const matchScore =
    keywords.length > 0 ? Math.round((matchedKeywords.length / keywords.length) * 100) : 0;
  const sectionGaps = detectSectionGaps(hydrated, rawResumeText);
  const suggestedTitle = buildSuggestedTitle(hydrated.title, input.targetRole);

  if (!input.createDraft) {
    return {
      ok: true,
      data: {
        resumeId: input.resumeId,
        draftResumeId: null,
        draftEditorUrl: null,
        suggestedTitle,
        matchScore,
        matchedKeywords: matchedKeywords.slice(0, 25),
        missingKeywords: missingKeywords.slice(0, 20),
        sectionGaps,
      },
    };
  }

  const quota = await ensureResumeQuota(admin, userId);
  if (!quota.ok) return quota;

  const { data: created, error: insertError } = await admin
    .from("resumes")
    .insert({
      user_id: userId,
      title: suggestedTitle,
      is_public: false,
      data: buildDraftDataClone(existing.data),
    })
    .select("id")
    .single();

  if (insertError) return { ok: false, error: "Failed to create tailored draft resume" };

  const draftId = String(created.id);
  revalidatePath("/dashboard");
  return {
    ok: true,
    data: {
      resumeId: input.resumeId,
      draftResumeId: draftId,
      draftEditorUrl: `${getAppUrl()}/editor/${draftId}`,
      suggestedTitle,
      matchScore,
      matchedKeywords: matchedKeywords.slice(0, 25),
      missingKeywords: missingKeywords.slice(0, 20),
      sectionGaps,
    },
  };
}
