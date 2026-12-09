import type { NextResponse } from "next/server";
import { z } from "zod";
import { generateResume } from "@/lib/ai";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { RESUME_LIMITS } from "@/constants/limits";

const generateResumeRequestSchema = z.object({
  fullName: z.string().trim().min(1).max(RESUME_LIMITS.MAX_FULL_NAME),
  jobTitle: z.string().trim().min(1).max(RESUME_LIMITS.MAX_JOB_TITLE),
  industry: z.string().max(120).optional().default(""),
  experience: z
    .array(
      z.object({
        company: z.string().max(150),
        title: z.string().max(150),
        startDate: z.string().max(30),
        endDate: z.string().max(30),
        description: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD),
      }),
    )
    .max(20)
    .optional()
    .default([]),
  noExperience: z.boolean().optional().default(false),
  projectDescription: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD).optional().default(""),
  education: z
    .array(
      z.object({
        degree: z.string().max(150),
        field: z.string().max(150),
        institution: z.string().max(150),
        year: z.string().max(20),
      }),
    )
    .max(10)
    .optional()
    .default([]),
  keySkills: z.string().max(1500).optional().default(""),
  locale: z.string().max(16).optional().default("en"),
});

export async function POST(request: Request): Promise<NextResponse> {
  return handleAiRoute({
    request,
    routeKey: "generate-resume",
    schema: generateResumeRequestSchema,
    errorCode: "aiErrorGenerateResume",
    execute: ({ locale, ...input }) => generateResume(input, locale),
  });
}
