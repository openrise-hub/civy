import type { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeATS } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const atsAnalysisRequestSchema = z.object({
  resumeText: z.string().trim().min(1).max(RESUME_LIMITS.MAX_TOTAL_CONTENT),
  jobDescription: z.string().max(15_000).optional().default(""),
  locale: z.string().max(16).optional().default("en"),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "ats-analysis",
    schema: atsAnalysisRequestSchema,
    errorCode: "aiErrorAtsAnalysis",
    execute: (input) => analyzeATS(input.resumeText, input.jobDescription, input.locale),
  });
}
