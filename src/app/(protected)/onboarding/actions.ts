"use server";

import { getAuthContext } from "@/lib/auth/session";
import { getTemplateList } from "@/lib/templates/registry";
import { FREE_TEMPLATES } from "@/constants/limits";
import { checkResumeQuota } from "@/lib/resumes/queries";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import type { Item, Section } from "@/types/resume";
import { generateResume, type ResumeInput, type ResumeOutput } from "@/lib/ai";

export interface OnboardingPayload {
  fullName: string;
  jobTitle: string;
  industry: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  locale?: string;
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
  skipAi?: boolean;
}

function suggestTemplate(industry: string): string {
  const freeSet = new Set<string>(FREE_TEMPLATES);
  const matching = getTemplateList().find(
    (entry) => freeSet.has(entry.name.toLowerCase()) && entry.industries.includes(industry),
  );
  return (matching?.name ?? "modern").toLowerCase();
}

function createSection(title: string, layout: "list" | "grid", items: Item[]): Section {
  return {
    id: createResumeId(),
    title,
    visible: true,
    content: { id: createResumeId(), layout, items },
  };
}

function buildSections(aiOutput: ResumeOutput): Section[] {
  const sections: Section[] = [];

  if (aiOutput.summary) {
    sections.push(
      createSection("Professional Summary", "list", [
        { id: createResumeId(), visible: true, type: "description", value: aiOutput.summary },
      ]),
    );
  }

  if (aiOutput.experience && aiOutput.experience.length > 0) {
    const items: Item[] = aiOutput.experience.map((exp) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${exp.title} at ${exp.company}\n${exp.dateRange}\n${exp.description}`,
    }));
    sections.push(createSection("Experience", "list", items));
  }

  if (aiOutput.projects && aiOutput.projects.length > 0) {
    const items: Item[] = aiOutput.projects.map((proj) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${proj.name}\n${proj.description}`,
    }));
    sections.push(createSection("Projects", "list", items));
  }

  if (aiOutput.education && aiOutput.education.length > 0) {
    const items: Item[] = aiOutput.education.map((edu) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${edu.degree} - ${edu.institution} (${edu.year})`,
    }));
    sections.push(createSection("Education", "list", items));
  }

  if (aiOutput.skills && aiOutput.skills.length > 0) {
    sections.push(
      createSection("Skills", "grid", [
        {
          id: createResumeId(),
          visible: true,
          type: "tags",
          value: { name: "Skills", items: aiOutput.skills, display: "pill" },
        },
      ]),
    );
  }

  return sections;
}

function buildContactDetails(payload: OnboardingPayload): Item[] {
  const details: Item[] = [];
  if (payload.email) {
    details.push({ id: createResumeId(), visible: true, type: "email", value: payload.email });
  }
  if (payload.phone) {
    details.push({ id: createResumeId(), visible: true, type: "phone", value: payload.phone });
  }
  if (payload.location) {
    details.push({ id: createResumeId(), visible: true, type: "location", value: payload.location });
  }
  if (payload.linkedin) {
    details.push({
      id: createResumeId(),
      visible: true,
      type: "link",
      value: { label: "LinkedIn", url: payload.linkedin },
    });
  }
  if (payload.website) {
    details.push({
      id: createResumeId(),
      visible: true,
      type: "link",
      value: { label: "Website", url: payload.website },
    });
  }
  return details;
}

export async function createOnboardingResume(
  payload: OnboardingPayload,
): Promise<{ editorId?: string; error?: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { error: "auth" };

  if (!payload.fullName.trim()) {
    return { error: "missingName" };
  }

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.allowed) {
    return { error: quota.isPremium ? "limitPro" : "limitFree" };
  }

  let sections: Section[] = [];
  if (!payload.skipAi) {
    const aiInput: ResumeInput = {
      fullName: payload.fullName,
      jobTitle: payload.jobTitle,
      industry: payload.industry,
      experience: payload.experience,
      noExperience: payload.noExperience,
      projectDescription: payload.projectDescription,
      education: payload.education,
      keySkills: payload.keySkills,
    };

    const aiOutput = await generateResume(aiInput, payload.locale ?? "en");
    if (!aiOutput) return { error: "aiErrorGenerateResume" };
    sections = buildSections(aiOutput);
  }

  const { data, error } = await auth.supabase
    .from("resumes")
    .insert({
      user_id: auth.user.id,
      title: `${payload.fullName}'s Resume`,
      data: {
        metadata: createDefaultMetadata(suggestTemplate(payload.industry)),
        personal: {
          fullName: payload.fullName,
          jobTitle: payload.jobTitle,
          details: buildContactDetails(payload),
        },
        sections,
      },
    })
    .select("id")
    .single();

  if (error) {
    return { error: "dbError" };
  }

  return { editorId: String(data.id) };
}
