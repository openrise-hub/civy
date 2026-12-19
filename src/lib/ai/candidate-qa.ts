import { z } from "zod";
import { callAndValidate } from "@/lib/ai-client";
import { getPrompt, renderPrompt } from "@/lib/ai/prompts";
import { getLocaleLabel } from "@/lib/locales";
import { redactInlinePii } from "@/lib/resumes/public-sanitizer";

const candidateQaOutputSchema = z.object({
  answer: z.string().trim().min(4).max(1600),
  groundedFacts: z.array(z.string().trim().min(2).max(240)).max(5).default([]),
  outOfScope: z.boolean().default(false),
});

export type CandidateQaResult = z.infer<typeof candidateQaOutputSchema>;

export async function answerCandidateQuestion(input: {
  dossierText: string;
  question: string;
  locale?: string | undefined;
}): Promise<CandidateQaResult | null> {
  const lang = getLocaleLabel(input.locale ?? "en");
  const safeDossier = redactInlinePii(input.dossierText).slice(0, 14_000);
  const safeQuestion = redactInlinePii(input.question).slice(0, 400);

  const prompt = renderPrompt("askCandidateUser", {
    dossierText: safeDossier,
    question: safeQuestion,
    lang,
  });

  const result = await callAndValidate(
    candidateQaOutputSchema,
    prompt,
    getPrompt("askCandidateSystem"),
    700,
  );
  if (!result) return null;

  return {
    answer: redactInlinePii(result.answer),
    groundedFacts: result.groundedFacts.map(redactInlinePii),
    outOfScope: result.outOfScope,
  };
}
