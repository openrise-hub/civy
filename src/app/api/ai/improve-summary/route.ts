import type { NextResponse } from "next/server";
import { z } from "zod";
import { improveSummary } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const improveSummaryRequestSchema = z.object({
  currentSummary: z.string().trim().min(1).max(RESUME_LIMITS.MAX_TEXT_FIELD),
  resumeText: z.string().max(RESUME_LIMITS.MAX_TOTAL_CONTENT).optional().default(""),
  locale: z.string().max(16).optional().default("en"),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
  industry: z.string().max(120).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "improve-summary",
    schema: improveSummaryRequestSchema,
    errorCode: "aiErrorImproveSummary",
    execute: (input) =>
      improveSummary(
        input.currentSummary,
        input.resumeText,
        input.locale,
        input.jobTitle,
        input.industry,
      ),
  });
}
