import { z } from "zod";
import { getLocaleLabel } from "@/lib/locales";
import { callAI, callAndValidate, RETRY_DELAY_MS, sleep } from "./ai-client";

const IMPROVE_TEXT_SYSTEM =
  "You are a professional resume editor. Improve bullet points without adding false information. NEVER fabricate, exaggerate, or add skills, metrics, or experiences not explicitly mentioned in the original text. Everything must be interview-safe.";

export async function improveText(
  text: string,
  locale = "en",
  jobTitle?: string,
): Promise<string | null> {
  const lang = getLocaleLabel(locale);
  const context = jobTitle ? ` for a ${jobTitle} role` : "";
  const prompt = `Rewrite this resume bullet point${context}. Use active language and an action verb. If the original includes numbers or metrics, preserve them. If not, do not invent them. Return ONLY the rewritten bullet point, with no explanations, no alternatives, and no markdown.\n\nOriginal:\n${text}\n\nRespond in ${lang}.`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await callAI(prompt, IMPROVE_TEXT_SYSTEM, 500);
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

const ATS_SYSTEM_PROMPT =
  "You are an expert resume writer with 20+ years of experience helping professionals get shortlisted at top companies. Respond with valid JSON only: no markdown, no code fences, no explanation.";

function buildATSPrompt(resumeText: string, jobDescription: string): string {
  if (jobDescription) {
    return `Compare this resume against the provided Job Description. If the match is poor due to missing core skills or domain mismatch, set matchVerdict to an honest explanation and score accordingly. Add role-specific keyword gaps. Rewrite the resume to better align with the JD while preserving ALL factual information exactly. Score it 1-100. NEVER fabricate, exaggerate, or add skills, metrics, or experiences not explicitly mentioned. Keep everything interview-safe. Return this JSON:\n{"score":80,"matchVerdict":"Strong match for this role","rewrittenResume":"FULL rewritten resume text aligned with the JD.","topIssues":["Specific fix 1","Specific fix 2"],"keywordGaps":["MissingKeyword1","MissingKeyword2"]}\n\nResume:\n${resumeText}\n\nJob Description:\n${jobDescription}`;
  }

  return `Rewrite this resume for maximum ATS compatibility (target 85+/100). Improve action verbs, phrasing, and keyword optimization. Score it 1-100 based on keyword alignment, structure, and impact. Identify the top 3-5 specific fixes needed. NEVER fabricate, exaggerate, or add skills, metrics, or experiences not explicitly mentioned. Keep everything interview-safe so every line is defensible. Return this JSON:\n{"score":80,"rewrittenResume":"FULL rewritten resume text with improved phrasing. Preserve ALL factual information exactly.","topIssues":["Specific fix 1","Specific fix 2"],"keywordGaps":[]}\n\nResume:\n${resumeText}`;
}

export async function analyzeATS(
  resumeText: string,
  jobDescription = "",
  locale = "en",
): Promise<ATSOutput | null> {
  const lang = getLocaleLabel(locale);
  const prompt = `${buildATSPrompt(resumeText, jobDescription)}\n\nRespond in ${lang}.`;
  return callAndValidate(atsSchema, prompt, ATS_SYSTEM_PROMPT, 1500);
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

const RESUME_SYSTEM_PROMPT = `You are a professional resume writer. Your job is to polish the candidate's real background into professional, impactful resume content. Respond with valid JSON only: no markdown, no code fences, no explanation. Follow this structure:
{
  "summary": "A professional 3-4 sentence summary synthesizing the candidate's real background.",
  "experience": [
    { "company": "...", "title": "...", "dateRange": "...", "description": "..." }
  ],
  "education": [
    { "degree": "...", "institution": "...", "year": "..." }
  ],
  "skills": ["8-12 skills"],
  "projects": [
    { "name": "...", "description": "..." }
  ]
}
If the candidate has experience entries: polish their descriptions into 2-4 action-oriented bullet points. Keep ALL company names, titles, and dates EXACTLY as provided.
If the candidate has NO experience: omit the experience array entirely. Instead, generate a projects array from their project description.
If the candidate is a new graduate: emphasize education and coursework in the summary.
If the candidate is a career changer: emphasize transferable skills and projects in the summary.
Always use exact names, titles, dates, institutions, and degrees as provided. Never invent. Polish language and structure only.`;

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
  return callAndValidate(resumeSchema, buildResumePrompt(input, lang), RESUME_SYSTEM_PROMPT, 1500);
}

const improveSectionSchema = z.object({
  items: z.array(z.string().min(3)),
});

const IMPROVE_SECTION_SYSTEM =
  "You are a professional resume editor with 20+ years of experience helping professionals get shortlisted at top companies. You rewrite resume sections to be cohesive, varied, and ATS-friendly. Respond with valid JSON only: no markdown, no code fences, no explanation.";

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
  const prompt = `Rewrite the ${sectionType} section${roleContext}${industryContext}.

Section Type: ${sectionType}
Number of Items: ${count}

Rules:
1. Rewrite ALL ${count} items. Return exactly ${count} items in the same order.
2. Use strong action verbs, and ensure no two items start with the same verb.
3. If an item has numbers or metrics, preserve them exactly. If not, do NOT invent them.
4. Vary sentence structure across items to avoid repeating the same pattern.
5. NEVER fabricate, exaggerate, or add skills, responsibilities, or achievements not explicitly mentioned in the original items.
6. Everything must be interview-safe so the candidate can defend every rewritten line.
7. Preserve all company names, job titles, dates, degree names, and institution names exactly as provided.

Original Items:
${itemsList}

Respond in ${lang}.
Return JSON only: {"items": ["...", "...", ...]}`;

  const result = await callAndValidate(improveSectionSchema, prompt, IMPROVE_SECTION_SYSTEM, 1000);
  if (result?.items.length === count) return result.items;
  return null;
}

const suggestSkillsSchema = z.object({
  skills: z.array(z.string().min(1)).min(8).max(15),
  reasoning: z.string().min(1),
});

const SUGGEST_SKILLS_SYSTEM =
  "You are a senior technical recruiter and career coach with 20+ years of experience evaluating resumes. You identify the skills a candidate should list to pass ATS filters and catch a recruiter's attention. Respond with valid JSON only: no markdown, no code fences, no explanation.";

export async function suggestSkills(
  resumeText: string,
  locale = "en",
  jobTitle?: string,
  industry?: string,
): Promise<{ skills: string[]; reasoning: string } | null> {
  const lang = getLocaleLabel(locale);
  const roleText = jobTitle ?? "professional";
  const industryText = industry ?? "general";
  const prompt = `Suggest 8-12 skills for a ${roleText} targeting the ${industryText} industry. Analyze the resume content below to determine what the candidate likely knows and what complementary skills would strengthen their profile.

Candidate Profile:
${resumeText}

Rules:
1. Include skills the candidate's experience implies they have (e.g., if they mention building APIs, include REST and backend frameworks).
2. Add high-demand skills for a ${roleText} in ${industryText} that would fill obvious gaps in their profile.
3. Mix technical skills, tools, methodologies, and 2-3 soft skills relevant to the role.
4. Order by relevance with the most important skills first.
5. NEVER suggest skills the candidate could not reasonably possess based on their experience level.
6. Do NOT list skills already explicitly mentioned in their resume unless expanding to a more specific or adjacent version.
7. Return 8-12 skills total. No more, no less.

Respond in ${lang}.
Return JSON only: {"skills": ["Skill 1", "Skill 2", "..."], "reasoning": "..."}`;

  return callAndValidate(suggestSkillsSchema, prompt, SUGGEST_SKILLS_SYSTEM, 800);
}

const improveSummarySchema = z.object({
  summary: z.string().min(10),
  changedFrom: z.string().min(1),
});

const IMPROVE_SUMMARY_SYSTEM =
  "You are a professional resume writer with 20+ years of experience writing executive summaries that get candidates shortlisted. You synthesize a candidate's full background into a compelling 3-4 sentence summary. Respond with valid JSON only: no markdown, no code fences, no explanation.";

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
  const prompt = `Rewrite the professional summary for a ${roleText} targeting the ${industryText} industry. Use the candidate's full resume below as source material so the summary reflects what the resume actually demonstrates.

Current Summary:
${currentSummary}

Full Resume for Context:
${resumeText}

Rules:
1. Keep it 3-4 sentences.
2. Lead with the candidate's strongest differentiator: what makes them hireable at a glance.
3. Mention years of experience and industry focus if present in the resume.
4. Highlight 2-3 concrete skills or achievements from the resume that are most relevant to a ${roleText} role.
5. NEVER fabricate, exaggerate, or claim experience, skills, or achievements not present in the resume content.
6. Do NOT repeat the job title as the first sentence; start with value.
7. Everything must be interview-safe.

Respond in ${lang}.
Return JSON only: {"summary": "...", "changedFrom": "..."}`;

  return callAndValidate(improveSummarySchema, prompt, IMPROVE_SUMMARY_SYSTEM, 800);
}
