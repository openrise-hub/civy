import type { NextResponse } from "next/server";
import { z } from "zod";
import { improveText } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const improveTextRequestSchema = z.object({
  text: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD),
  locale: z.string().max(16).optional().default("en"),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "improve-text",
    schema: improveTextRequestSchema,
    errorCode: "aiErrorImproveText",
    execute: async (input) => {
      if (!input.text.trim()) {
        return { text: "" };
      }
      const improved = await improveText(input.text, input.locale, input.jobTitle);
      return improved ? { text: improved } : null;
    },
  });
}
