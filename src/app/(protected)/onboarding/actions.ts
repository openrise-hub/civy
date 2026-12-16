"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { getAuthContext } from "@/lib/auth/session";
import { getTemplateList } from "@/lib/templates/registry";
import { DEFAULT_TEMPLATE, FREE_TEMPLATES } from "@/constants/limits";
import { checkResumeQuota } from "@/lib/resumes/queries";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import { persistPersonalProfile } from "@/lib/profile/personal-profile-store";
import { extractLedgerEntriesFromOnboarding } from "@/lib/ledger/ledger-extract";
import { seedEntriesBatch } from "@/lib/ledger/ledger-store";
import type { Item, PersonalInfo, Section } from "@/types/resume";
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
    (entry) => freeSet.has(entry.id) && entry.industries.includes(industry),
  );
  return matching?.id ?? DEFAULT_TEMPLATE;
}

function createSection(title: string, layout: "list" | "grid", items: Item[]): Section {
  return {
    id: createResumeId(),
    title,
    visible: true,
    content: { id: createResumeId(), layout, items },
  };
}

interface DefaultSectionLabels {
  summarySection: string;
  experienceSection: string;
  projectsSection: string;
  educationSection: string;
  skillsSection: string;
  linkedin: string;
  website: string;
}

function buildSections(aiOutput: ResumeOutput, labels: DefaultSectionLabels): Section[] {
  const sections: Section[] = [];

  if (aiOutput.summary) {
    sections.push(
      createSection(labels.summarySection, "list", [
        { id: createResumeId(), visible: true, type: "description", value: aiOutput.summary },
      ]),
    );
  }

  if (aiOutput.experience && aiOutput.experience.length > 0) {
    const items: Item[] = aiOutput.experience.map((exp) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${exp.title} - ${exp.company}\n${exp.dateRange}\n${exp.description}`,
    }));
    sections.push(createSection(labels.experienceSection, "list", items));
  }

  if (aiOutput.projects && aiOutput.projects.length > 0) {
    const items: Item[] = aiOutput.projects.map((proj) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${proj.name}\n${proj.description}`,
    }));
    sections.push(createSection(labels.projectsSection, "list", items));
  }

  if (aiOutput.education && aiOutput.education.length > 0) {
    const items: Item[] = aiOutput.education.map((edu) => ({
      id: createResumeId(),
      visible: true,
      type: "description",
      value: `${edu.degree} - ${edu.institution} (${edu.year})`,
    }));
    sections.push(createSection(labels.educationSection, "list", items));
  }

  if (aiOutput.skills && aiOutput.skills.length > 0) {
    sections.push(
      createSection(labels.skillsSection, "grid", [
        {
          id: createResumeId(),
          visible: true,
          type: "tags",
          value: { name: labels.skillsSection, items: aiOutput.skills, display: "text" },
        },
      ]),
    );
  }

  return sections;
}

function buildContactDetails(payload: OnboardingPayload, labels: DefaultSectionLabels): Item[] {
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
      value: { label: labels.linkedin, url: payload.linkedin },
    });
  }
  if (payload.website) {
    details.push({
      id: createResumeId(),
      visible: true,
      type: "link",
      value: { label: labels.website, url: payload.website },
    });
  }
  return details;
}

function buildPersonalInfo(
  payload: OnboardingPayload,
  labels: DefaultSectionLabels,
): PersonalInfo {
  const trimmedTitle = payload.jobTitle.trim();
  return {
    fullName: payload.fullName.trim(),
    ...(trimmedTitle ? { jobTitle: trimmedTitle } : {}),
    details: buildContactDetails(payload, labels),
  };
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

  const tDefaults = await getTranslations("onboarding.defaults");
  const defaultLabels: DefaultSectionLabels = {
    summarySection: tDefaults("summarySection"),
    experienceSection: tDefaults("experienceSection"),
    projectsSection: tDefaults("projectsSection"),
    educationSection: tDefaults("educationSection"),
    skillsSection: tDefaults("skillsSection"),
    linkedin: tDefaults("linkedin"),
    website: tDefaults("website"),
  };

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
    sections = buildSections(aiOutput, defaultLabels);
  }

  const personal = buildPersonalInfo(payload, defaultLabels);

  const { data, error } = await auth.supabase
    .from("resumes")
    .insert({
      user_id: auth.user.id,
      title: tDefaults("resumeTitle", { name: payload.fullName }),
      data: {
        metadata: createDefaultMetadata(suggestTemplate(payload.industry)),
        personal,
        sections,
      },
    })
    .select("id")
    .single();

  if (error) {
    return { error: "dbError" };
  }

  if (!payload.skipAi) {
    await Promise.all([
      persistPersonalProfile(auth.supabase, auth.user.id, personal),
      seedEntriesBatch(auth.supabase, auth.user.id, extractLedgerEntriesFromOnboarding(payload)),
    ]);
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/ledger");
  }

  return { editorId: String(data.id) };
}
