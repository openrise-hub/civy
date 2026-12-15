import { isLinkItem, isStringItem } from "@/lib/resume-helpers";
import { DEFAULT_TEMPLATE } from "@/constants/limits";
import type { PersonalInfo, Resume, Section } from "@/types/resume";
import type { OnboardingPayload } from "./actions";
import type { PersonalStepState } from "./PersonalStep";
import type { ExpEntry } from "./ExperienceStep";
import type { EduEntry } from "./EducationStep";

export interface OnboardingPreviewLabels {
  present: string;
  untitled: string;
  experience: string;
  roleFallback: string;
  education: string;
  formatDegreeField: (degree: string, field: string) => string;
  formatDegreeOnly: (degree: string) => string;
  skills: string;
  targetRoleFallback: string;
  resumeTitleFallback: string;
  nameFallback: string;
}

const DEFAULT_PREVIEW_LABELS: OnboardingPreviewLabels = {
  present: "Present",
  untitled: "Untitled",
  experience: "Experience",
  roleFallback: "Role",
  education: "Education",
  formatDegreeField: (degree, field) => `${degree} in ${field}`,
  formatDegreeOnly: (degree) => degree,
  skills: "Skills",
  targetRoleFallback: "Your Target Role",
  resumeTitleFallback: "Your Resume",
  nameFallback: "Your Name",
};

export interface OnboardingDraftInput {
  personal: PersonalStepState;
  noExperience: boolean;
  experience: ExpEntry[];
  projectDescription: string;
  education: EduEntry[];
  keySkills: string;
  labels?: OnboardingPreviewLabels;
}

function pickText(current: string, fallback: string | undefined): string {
  if (current.length > 0) return current;
  return fallback ?? "";
}

function findContactValue(
  details: PersonalInfo["details"],
  kind: "email" | "phone" | "location",
): string {
  for (const item of details) {
    if (item.type === kind && isStringItem(item)) return item.value;
  }
  return "";
}

function findSocialUrls(details: PersonalInfo["details"]): { linkedin: string; website: string } {
  const links = details.filter(isLinkItem);
  const linkedin = links.find((item) => item.value.url.toLowerCase().includes("linkedin"));
  const website = links.find((item) => item !== linkedin);
  return {
    linkedin: linkedin?.value.url ?? "",
    website: website?.value.url ?? "",
  };
}

export function mergeSavedProfileIntoOnboarding(
  prev: PersonalStepState,
  profile: PersonalInfo,
): PersonalStepState {
  if (prev.fullName.trim().length > 0) return prev;
  const email = findContactValue(profile.details, "email");
  const phone = findContactValue(profile.details, "phone");
  const location = findContactValue(profile.details, "location");
  const social = findSocialUrls(profile.details);

  return {
    ...prev,
    fullName: pickText(prev.fullName, profile.fullName),
    jobTitleSearch: pickText(prev.jobTitleSearch, profile.jobTitle),
    jobTitleTyped: pickText(prev.jobTitleTyped, profile.jobTitle),
    email: pickText(prev.email, email),
    phone: pickText(prev.phone, phone),
    locationSearch: pickText(prev.locationSearch, location),
    locationTyped: pickText(prev.locationTyped, location),
    linkedin: pickText(prev.linkedin, social.linkedin),
    website: pickText(prev.website, social.website),
  };
}

export function resolveOnboardingField(selected: string, searchText: string, typed?: string): string {
  if (selected) return selected;
  if (typed) return typed;
  return searchText;
}

export function buildGeneratedPayload(
  input: OnboardingDraftInput & { locale: string },
): OnboardingPayload {
  const { personal, locale, noExperience, experience, projectDescription, education, keySkills } = input;
  return {
    fullName: personal.fullName,
    jobTitle: resolveOnboardingField(personal.jobTitleValue, personal.jobTitleSearch, personal.jobTitleTyped),
    industry: resolveOnboardingField(personal.industryValue, personal.industrySearch),
    email: personal.email,
    phone: personal.phone,
    location: resolveOnboardingField(personal.locationValue, personal.locationSearch, personal.locationTyped),
    linkedin: personal.linkedin,
    website: personal.website,
    locale,
    experience: noExperience
      ? []
      : experience
          .filter((entry) => entry.company || entry.title)
          .map((entry) => ({
            company: entry.company,
            title: entry.title,
            startDate: entry.startDate,
            endDate: entry.currentRole ? "Present" : entry.endDate,
            description: entry.description,
          })),
    noExperience,
    projectDescription,
    education: education.filter((entry) => entry.institution || entry.field),
    keySkills,
  };
}

export function buildSkippedPayload(fullName: string, fallbackName = "Untitled"): OnboardingPayload {
  return {
    fullName: fullName || fallbackName,
    jobTitle: "",
    industry: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
    experience: [],
    noExperience: false,
    projectDescription: "",
    education: [],
    keySkills: "",
    skipAi: true,
  };
}

function buildExperienceSection(
  entries: ExpEntry[],
  noExperience: boolean,
  labels: OnboardingPreviewLabels,
): Section | null {
  const valid = noExperience ? [] : entries.filter((e) => e.company || e.title);
  if (valid.length === 0) return null;
  return {
    id: "sec-exp",
    title: labels.experience,
    visible: true,
    content: {
      id: "sec-exp-content",
      layout: "list",
      items: valid.flatMap((entry, idx) => [
        {
          id: `e-h-${String(idx)}`,
          type: "heading" as const,
          value: `${entry.title || labels.roleFallback}${entry.company ? ` - ${entry.company}` : ""}`,
          visible: true,
        },
        {
          id: `e-d-${String(idx)}`,
          type: "date-range" as const,
          value: {
            startDate: entry.startDate || "2022",
            endDate: entry.currentRole ? labels.present : (entry.endDate || labels.present),
          },
          visible: true,
        },
        ...(entry.description
          ? [{ id: `e-b-${String(idx)}`, type: "description" as const, value: entry.description, visible: true }]
          : []),
      ]),
    },
  };
}

function buildEducationSection(entries: EduEntry[], labels: OnboardingPreviewLabels): Section | null {
  const valid = entries.filter((e) => e.institution || e.field);
  if (valid.length === 0) return null;
  return {
    id: "sec-edu",
    title: labels.education,
    visible: true,
    content: {
      id: "sec-edu-content",
      layout: "list",
      items: valid.flatMap((entry, idx) => [
        {
          id: `ed-h-${String(idx)}`,
          type: "heading" as const,
          value: entry.field
            ? labels.formatDegreeField(entry.degree, entry.field)
            : labels.formatDegreeOnly(entry.degree),
          visible: true,
        },
        ...(entry.institution
          ? [{ id: `ed-s-${String(idx)}`, type: "sub-heading" as const, value: entry.institution, visible: true }]
          : []),
      ]),
    },
  };
}

function buildSkillsSection(keySkills: string, labels: OnboardingPreviewLabels): Section | null {
  const tags = keySkills.split(",").map((s) => s.trim()).filter(Boolean);
  if (tags.length === 0) return null;
  return {
    id: "sec-skills",
    title: labels.skills,
    visible: true,
    content: {
      id: "sec-skills-content",
      layout: "list",
      items: [{ id: "sk-1", type: "tags", value: { items: tags, display: "text" }, visible: true }],
    },
  };
}

export function buildLivePreviewResume(input: OnboardingDraftInput): Resume {
  const labels = input.labels ?? DEFAULT_PREVIEW_LABELS;
  const details: Resume["personal"]["details"] = [];
  if (input.personal.email) details.push({ id: "p-email", type: "email", value: input.personal.email, visible: true });
  if (input.personal.phone) details.push({ id: "p-phone", type: "phone", value: input.personal.phone, visible: true });
  const loc = resolveOnboardingField(
    input.personal.locationValue,
    input.personal.locationSearch,
    input.personal.locationTyped,
  );
  if (loc) details.push({ id: "p-loc", type: "location", value: loc, visible: true });

  const sections = [
    buildExperienceSection(input.experience, input.noExperience, labels),
    buildEducationSection(input.education, labels),
    buildSkillsSection(input.keySkills, labels),
  ].filter((sec): sec is Section => sec !== null);

  const now = new Date().toISOString();
  const jobTitle =
    resolveOnboardingField(
      input.personal.jobTitleValue,
      input.personal.jobTitleSearch,
      input.personal.jobTitleTyped,
    ) || labels.targetRoleFallback;

  return {
    id: "onboarding-preview",
    userId: "onboarding",
    title: input.personal.fullName || labels.resumeTitleFallback,
    isPublic: false,
    createdAt: now,
    updatedAt: now,
    personal: {
      fullName: input.personal.fullName || labels.nameFallback,
      jobTitle,
      details,
    },
    sections,
    metadata: {
      template: DEFAULT_TEMPLATE,
      colors: { background: "#ffffff", text: "#1e293b", accents: ["#0b1215"] },
      typography: { fontFamily: "Inter", fontSize: "md" },
      showTopNote: false,
      showFooter: false,
    },
  };
}
