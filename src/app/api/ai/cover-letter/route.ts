import type { NextResponse } from "next/server";
import { z } from "zod";
import { draftCoverLetter } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const coverLetterRequestSchema = z.object({
  resumeText: z.string().trim().min(20).max(RESUME_LIMITS.MAX_TOTAL_CONTENT),
  companyName: z.string().max(120).optional().default(""),
  roleTitle: z.string().max(120).optional().default(""),
  recipientName: z.string().max(120).optional().default(""),
  jobDescription: z.string().max(8000).optional().default(""),
  locale: z.string().max(16).optional().default("en"),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "cover-letter",
    schema: coverLetterRequestSchema,
    errorCode: "aiErrorImproveText",
    execute: (input) => draftCoverLetter(input),
  });
}
