import type { NextResponse } from "next/server";
import { z } from "zod";
import { suggestSkills } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const suggestSkillsRequestSchema = z.object({
  resumeText: z.string().trim().min(1).max(RESUME_LIMITS.MAX_TOTAL_CONTENT),
  locale: z.string().max(16).optional().default("en"),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
  industry: z.string().max(120).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "suggest-skills",
    schema: suggestSkillsRequestSchema,
    errorCode: "aiErrorSuggestSkills",
    execute: (input) =>
      suggestSkills(input.resumeText, input.locale, input.jobTitle, input.industry),
  });
}
