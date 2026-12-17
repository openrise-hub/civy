import { z } from "zod";
import { getLocaleLabel } from "@/lib/locales";
import { getPrompt, renderPrompt } from "@/lib/ai/prompts";
import { callAI, callAndValidate, RETRY_DELAY_MS, sleep } from "./ai-client";

export async function improveText(
  text: string,
  locale = "en",
  jobTitle?: string,
): Promise<string | null> {
  const lang = getLocaleLabel(locale);
  const roleContext = jobTitle ? ` for a ${jobTitle} role` : "";
  const prompt = renderPrompt("improveTextUser", { roleContext, text, lang });
  const system = getPrompt("improveTextSystem");

  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await callAI(prompt, system, 500);
    if (result && result !== text && !result.includes("```") && result.trim().length > 3) {
      return result;
    }
    if (attempt < 2) {
      await sleep(RETRY_DELAY_MS);
    }
  }
  return null;
}

const atsSchema = z.object({
  score: z.number().int().min(0).max(100),
  rewrittenResume: z.string().min(10),
  topIssues: z.array(z.string().min(1)).min(1).max(10),
  keywordGaps: z.array(z.string()),
  matchVerdict: z.string().optional(),
});

export type ATSOutput = z.infer<typeof atsSchema>;

export async function analyzeATS(
  resumeText: string,
  jobDescription = "",
  locale = "en",
): Promise<ATSOutput | null> {
  const lang = getLocaleLabel(locale);
  const prompt = jobDescription
    ? renderPrompt("atsWithJdUser", { resumeText, jobDescription, lang })
    : renderPrompt("atsGeneralUser", { resumeText, lang });
  return callAndValidate(atsSchema, prompt, getPrompt("atsSystem"), 1500, {
    tier: "heavy",
  });
}

export interface ResumeInput {
  fullName: string;
  jobTitle: string;
  industry: string;
  experience: {
    company: string;
    title: string;
    startDate: string;
    endDate: string;
    description: string;
  }[];
  noExperience: boolean;
  projectDescription: string;
  education: {
    degree: string;
    field: string;
    institution: string;
    year: string;
  }[];
  keySkills: string;
}

const resumeSchema = z.object({
  summary: z.string().min(10),
  experience: z
    .array(
      z.object({
        company: z.string(),
        title: z.string(),
        dateRange: z.string(),
        description: z.string().min(5),
      }),
    )
    .optional(),
  education: z
    .array(
      z.object({
        degree: z.string(),
        institution: z.string(),
        year: z.string(),
      }),
    )
    .optional(),
  skills: z.array(z.string()).optional(),
  projects: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
      }),
    )
    .optional(),
});

export type ResumeOutput = z.infer<typeof resumeSchema>;

function buildResumePrompt(input: ResumeInput, lang: string): string {
  const lines: string[] = [
    `Polish this resume for a ${input.jobTitle || "professional"} targeting the ${input.industry || "general"} industry.`,
    "",
    `Full Name: ${input.fullName}`,
    `Job Title: ${input.jobTitle}`,
    `Industry: ${input.industry}`,
    "",
  ];

  if (!input.noExperience && input.experience.length > 0) {
    lines.push("--- Work Experience (preserve companies, titles, and dates exactly) ---");
    for (const exp of input.experience) {
      const dateRange = `${exp.startDate} - ${exp.endDate || "Present"}`;
      lines.push(`Company: ${exp.company} | Role: ${exp.title} | Dates: ${dateRange}`);
      lines.push(`What I did: ${exp.description}`);
      lines.push("---");
    }
  } else {
    lines.push("--- No Professional Experience ---");
    lines.push(`Project & Background Description: ${input.projectDescription}`);
  }

  lines.push("");
  if (input.education.length > 0) {
    lines.push("--- Education (preserve institutions and degrees exactly) ---");
    for (const edu of input.education) {
      lines.push(
        `Degree: ${edu.degree} | Field: ${edu.field} | Institution: ${edu.institution} | Year: ${edu.year}`,
      );
    }
  }

  lines.push("", "--- Skills ---", input.keySkills || "Not provided", "", `Respond in ${lang}.`);
  return lines.join("\n");
}

export async function generateResume(
  input: ResumeInput,
  locale = "en",
): Promise<ResumeOutput | null> {
  const lang = getLocaleLabel(locale);
  return callAndValidate(
    resumeSchema,
    buildResumePrompt(input, lang),
    getPrompt("resumeSystem"),
    1500,
    { tier: "heavy" },
  );
}

const improveSectionSchema = z.object({
  items: z.array(z.string().min(3)),
});

export async function improveSection(
  sectionItems: string[],
  sectionType: string,
  locale = "en",
  jobTitle?: string,
  industry?: string,
): Promise<string[] | null> {
  const lang = getLocaleLabel(locale);
  const roleContext = jobTitle ? ` for a ${jobTitle} role` : "";
  const industryContext = industry ? ` targeting the ${industry} industry` : "";
  const itemsList = sectionItems.map((item, i) => `${i + 1}. ${item}`).join("\n");
  const count = sectionItems.length;
  const prompt = renderPrompt("improveSectionUser", {
    sectionType,
    roleContext,
    industryContext,
    count: String(count),
    itemsList,
    lang,
  });

  const result = await callAndValidate(
    improveSectionSchema,
    prompt,
    getPrompt("improveSectionSystem"),
    1000,
  );
  if (result?.items.length === count) return result.items;
  return null;
}

const suggestSkillsSchema = z.object({
  skills: z.array(z.string().min(1)).min(8).max(15),
  reasoning: z.string().min(1),
});

export async function suggestSkills(
  resumeText: string,
  locale = "en",
  jobTitle?: string,
  industry?: string,
): Promise<{ skills: string[]; reasoning: string } | null> {
  const lang = getLocaleLabel(locale);
  const roleText = jobTitle ?? "professional";
  const industryText = industry ?? "general";
  const prompt = renderPrompt("suggestSkillsUser", {
    roleText,
    industryText,
    resumeText,
    lang,
  });

  return callAndValidate(suggestSkillsSchema, prompt, getPrompt("suggestSkillsSystem"), 800);
}

const improveSummarySchema = z.object({
  summary: z.string().min(10),
  changedFrom: z.string().min(1),
});

export async function improveSummary(
  currentSummary: string,
  resumeText: string,
  locale = "en",
  jobTitle?: string,
  industry?: string,
): Promise<{ summary: string; changedFrom: string } | null> {
  const lang = getLocaleLabel(locale);
  const roleText = jobTitle ?? "professional";
  const industryText = industry ?? "general";
  const prompt = renderPrompt("improveSummaryUser", {
    roleText,
    industryText,
    currentSummary,
    resumeText,
    lang,
  });

  return callAndValidate(improveSummarySchema, prompt, getPrompt("improveSummarySystem"), 800);
}

const coverLetterAiSchema = z.object({
  salutation: z.string().min(2),
  body: z.string().min(40),
  signOff: z.string().min(2),
});

export type CoverLetterDraftOutput = z.infer<typeof coverLetterAiSchema>;

export async function draftCoverLetter(input: {
  resumeText: string;
  companyName: string;
  roleTitle: string;
  recipientName?: string | undefined;
  jobDescription?: string | undefined;
  locale?: string | undefined;
}): Promise<CoverLetterDraftOutput | null> {
  const lang = getLocaleLabel(input.locale ?? "en");
  const prompt = renderPrompt("coverLetterUser", {
    companyName: input.companyName || "the company",
    roleTitle: input.roleTitle || "the role",
    recipientName: input.recipientName && input.recipientName.length > 0 ? input.recipientName : "Hiring Team",
    resumeText: input.resumeText,
    jobDescription: input.jobDescription && input.jobDescription.length > 0 ? input.jobDescription : "Not provided",
    lang,
  });

  return callAndValidate(
    coverLetterAiSchema,
    prompt,
    getPrompt("coverLetterSystem"),
    1000,
    { tier: "heavy" },
  );
}
