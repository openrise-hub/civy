import { z } from "zod";
import { getLocaleLabel } from "@/lib/locales";
import { callAndValidate } from "@/lib/ai-client";
import { getPrompt, renderPrompt } from "./prompts";

const bulletTargetSchema = z.object({
  itemId: z.string().trim().min(1).max(100),
  sectionId: z.string().trim().min(1).max(100),
  sectionTitle: z.string().trim().min(1).max(120),
  text: z.string().trim().min(10).max(2400),
});

export type InterrogationBulletInput = z.infer<typeof bulletTargetSchema>;

export const interrogateQuestionsRequestSchema = z.object({
  mode: z.literal("questions"),
  bullets: z.array(bulletTargetSchema).min(1).max(5),
  targetRole: z.string().trim().max(120).optional(),
  locale: z.string().trim().max(12).optional(),
});

const interrogationAnswerSchema = z.object({
  questionId: z.string().trim().min(1).max(60),
  itemId: z.string().trim().min(1).max(100),
  question: z.string().trim().min(4).max(400),
  answer: z.string().trim().max(1000),
  skipMetric: z.boolean().optional(),
});

export const interrogateSynthesizeRequestSchema = z.object({
  mode: z.literal("synthesize"),
  bullets: z.array(bulletTargetSchema).min(1).max(5),
  answers: z.array(interrogationAnswerSchema).min(1).max(12),
  targetRole: z.string().trim().max(120).optional(),
  locale: z.string().trim().max(12).optional(),
});

export const interrogateRequestSchema = z.discriminatedUnion("mode", [
  interrogateQuestionsRequestSchema,
  interrogateSynthesizeRequestSchema,
]);

export type InterrogateRequest = z.infer<typeof interrogateRequestSchema>;

const questionsAiOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        itemId: z.string().trim().min(1),
        prompt: z.string().trim().min(8),
        targetSignal: z.string().trim().min(2),
        placeholder: z.string().trim().min(2),
      }),
    )
    .min(1)
    .max(10),
});

const synthesizeAiOutputSchema = z.object({
  rewrites: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        sectionId: z.string().trim().min(1),
        before: z.string().trim().min(1),
        after: z.string().trim().min(8),
        rationale: z.string().trim().min(4),
      }),
    )
    .min(1)
    .max(6),
});

export interface InterrogationQuestion {
  id: string;
  itemId: string;
  prompt: string;
  targetSignal: string;
  placeholder: string;
}

export interface GroundedRewrite {
  itemId: string;
  sectionId: string;
  before: string;
  after: string;
  rationale: string;
}

export type InterrogateResponsePayload =
  | { mode: "questions"; questions: InterrogationQuestion[] }
  | { mode: "synthesize"; rewrites: GroundedRewrite[] };

function formatRoleContext(targetRole?: string): string {
  const cleaned = targetRole?.trim() ?? "";
  return cleaned.length > 0 ? ` for a ${cleaned} role` : "";
}

export async function generateInterrogationQuestions(
  input: z.infer<typeof interrogateQuestionsRequestSchema>,
): Promise<{ mode: "questions"; questions: InterrogationQuestion[] } | null> {
  const lang = getLocaleLabel(input.locale ?? "en");
  const prompt = renderPrompt("interrogateBulletsUser", {
    roleContext: formatRoleContext(input.targetRole),
    bulletsJson: JSON.stringify(input.bullets),
    lang,
  });

  const parsed = await callAndValidate(
    questionsAiOutputSchema,
    prompt,
    getPrompt("interrogateBulletsSystem"),
    1100,
  );
  if (!parsed) return null;

  const validItemIds = new Set(input.bullets.map((b) => b.itemId));
  const fallbackItemId = input.bullets[0]?.itemId ?? "";
  const questions = parsed.questions.slice(0, 8).map((q, index) => ({
    id: q.id || `q${String(index + 1)}`,
    itemId: validItemIds.has(q.itemId) ? q.itemId : fallbackItemId,
    prompt: q.prompt,
    targetSignal: q.targetSignal,
    placeholder: q.placeholder,
  }));

  return { mode: "questions", questions };
}

export async function synthesizeGroundedRewrites(
  input: z.infer<typeof interrogateSynthesizeRequestSchema>,
): Promise<{ mode: "synthesize"; rewrites: GroundedRewrite[] } | null> {
  const lang = getLocaleLabel(input.locale ?? "en");
  const prompt = renderPrompt("synthesizeTruthUser", {
    roleContext: formatRoleContext(input.targetRole),
    bulletsJson: JSON.stringify(input.bullets),
    answersJson: JSON.stringify(input.answers),
    lang,
  });

  const parsed = await callAndValidate(
    synthesizeAiOutputSchema,
    prompt,
    getPrompt("synthesizeTruthSystem"),
    1600,
  );
  if (!parsed) return null;

  const bulletMap = new Map(input.bullets.map((b) => [b.itemId, b]));
  const rewrites = parsed.rewrites
    .filter((rw) => bulletMap.has(rw.itemId))
    .map((rw) => {
      const origin = bulletMap.get(rw.itemId);
      return {
        itemId: rw.itemId,
        sectionId: origin?.sectionId ?? rw.sectionId,
        before: origin?.text ?? rw.before,
        after: rw.after,
        rationale: rw.rationale,
      };
    });

  if (rewrites.length === 0) return null;
  return { mode: "synthesize", rewrites };
}

export async function runInterrogationStep(
  input: InterrogateRequest,
): Promise<InterrogateResponsePayload | null> {
  if (input.mode === "questions") {
    return generateInterrogationQuestions(input);
  }
  return synthesizeGroundedRewrites(input);
}
