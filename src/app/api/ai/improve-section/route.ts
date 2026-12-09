import type { NextResponse } from "next/server";
import { z } from "zod";
import { improveSection } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const improveSectionRequestSchema = z.object({
  items: z
    .array(z.string().min(1).max(RESUME_LIMITS.MAX_TEXT_FIELD))
    .min(1)
    .max(RESUME_LIMITS.MAX_ITEMS_PER_SECTION),
  sectionType: z.string().max(120).optional().default(""),
  locale: z.string().max(16).optional().default("en"),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
  industry: z.string().max(120).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "improve-section",
    schema: improveSectionRequestSchema,
    errorCode: "aiErrorImproveSection",
    execute: async (input) => {
      const items = await improveSection(
        input.items,
        input.sectionType,
        input.locale,
        input.jobTitle,
        input.industry,
      );
      return items ? { items } : null;
    },
  });
}
