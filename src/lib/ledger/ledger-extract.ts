import { DEFAULT_TEMPLATE } from "@/constants/limits";
import { isStringItem } from "@/lib/resume-helpers";
import {
  buildCrossCvLibrary,
  type LibraryEntry,
  type LibrarySourceResume,
} from "@/lib/resumes/cross-cv-library";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import type { Item, PersonalInfo, Resume, Section } from "@/types/resume";
import type { CareerEntryInput, CareerEntryKind } from "./ledger-schema";

export interface CompiledLedgerCvPayload {
  summary?: string | undefined;
  experience: {
    title: string;
    organization: string;
    dateStart: string;
    dateEnd: string;
    bullets: string[];
  }[];
  projects?: {
    name: string;
    summary: string;
  }[] | undefined;
  education?: {
    degree: string;
    institution: string;
    dateRange: string;
  }[] | undefined;
  skills: string[];
}

export interface OnboardingSeedInput {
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

export interface CompiledSectionLabels {
  summary: string;
  experience: string;
  projects: string;
  education: string;
  skills: string;
}

const DEFAULT_SECTION_LABELS: CompiledSectionLabels = {
  summary: "Professional Summary",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
};

function mapCategoryToKind(entry: LibraryEntry): CareerEntryKind {
  switch (entry.category) {
    case "experience":
      return "role";
    case "education":
      return "education";
    case "skills":
      return "skill_group";
    case "summary":
      return "achievement";
    case "other":
      return entry.sectionTitle.toLowerCase().includes("project") ? "project" : "achievement";
  }
}

function readDatesFromItems(items: Item[]): { dateStart: string; dateEnd: string } {
  const dateItem = items.find((item) => item.type === "date-range");
  if (dateItem?.type !== "date-range") return { dateStart: "", dateEnd: "" };
  return {
    dateStart: dateItem.value.startDate.trim().slice(0, 40),
    dateEnd: (dateItem.value.endDate ?? "").trim().slice(0, 40),
  };
}

function collectBlockDescription(items: Item[]): string {
  const parts: string[] = [];
  for (const item of items) {
    if (item.type === "description" && isStringItem(item)) {
      const trimmed = item.value.trim();
      if (trimmed.length > 0) parts.push(trimmed);
    }
  }
  return parts.join("\n").slice(0, 6000);
}

function collectBlockTags(items: Item[]): string[] {
  const tags: string[] = [];
  for (const item of items) {
    if (item.type !== "tags") continue;
    for (const raw of item.value.items) {
      const clean = raw.trim().slice(0, 60);
      if (clean.length > 0 && !tags.includes(clean) && tags.length < 30) {
        tags.push(clean);
      }
    }
  }
  return tags;
}

export function careerEntryDedupeKey(entry: Pick<CareerEntryInput, "kind" | "title" | "organization">): string {
  return [
    entry.kind,
    entry.title.trim().toLowerCase(),
    entry.organization.trim().toLowerCase(),
  ].join("::");
}

export function extractLedgerEntriesFromResumes(resumes: LibrarySourceResume[]): CareerEntryInput[] {
  const library = buildCrossCvLibrary(resumes);
  const seen = new Set<string>();
  const out: CareerEntryInput[] = [];

  for (const entry of library.entries) {
    const kind = mapCategoryToKind(entry);
    const title = entry.title.trim().slice(0, 160);
    if (title.length === 0) continue;

    const organization = entry.subtitle.trim().slice(0, 160);
    const { dateStart, dateEnd } = readDatesFromItems(entry.items);
    const candidate: CareerEntryInput = {
      kind,
      title,
      organization,
      dateStart,
      dateEnd,
      baseDescription: collectBlockDescription(entry.items),
      tags: collectBlockTags(entry.items),
      metrics: [],
    };
    const key = careerEntryDedupeKey(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(candidate);
  }

  return out;
}

function pushOnboardingExperience(out: CareerEntryInput[], payload: OnboardingSeedInput): void {
  if (!payload.noExperience) {
    for (const exp of payload.experience) {
      const title = (exp.title || exp.company).trim().slice(0, 160);
      if (!title) continue;
      out.push({
        kind: "role",
        title,
        organization: exp.company.trim().slice(0, 160),
        dateStart: exp.startDate.trim().slice(0, 40),
        dateEnd: exp.endDate.trim().slice(0, 40),
        baseDescription: exp.description.trim().slice(0, 6000),
        tags: [],
        metrics: [],
      });
    }
    return;
  }
  const projectText = payload.projectDescription.trim();
  if (projectText.length > 0) {
    out.push({
      kind: "project",
      title: "Featured Projects",
      organization: "",
      dateStart: "",
      dateEnd: "",
      baseDescription: projectText.slice(0, 6000),
      tags: [],
      metrics: [],
    });
  }
}

function pushOnboardingEducation(out: CareerEntryInput[], education: OnboardingSeedInput["education"]): void {
  for (const edu of education) {
    const label = edu.field ? `${edu.degree} in ${edu.field}` : edu.degree;
    const title = label.trim().slice(0, 160);
    const org = edu.institution.trim().slice(0, 160);
    if (!title || !org) continue;
    out.push({
      kind: "education",
      title,
      organization: org,
      dateStart: edu.year.trim().slice(0, 40),
      dateEnd: "",
      baseDescription: "",
      tags: [],
      metrics: [],
    });
  }
}

function pushOnboardingSkills(out: CareerEntryInput[], rawSkills: string): void {
  const parsedSkills = rawSkills
    .split(",")
    .map((s) => s.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 30);
  if (parsedSkills.length === 0) return;
  out.push({
    kind: "skill_group",
    title: "Core Skills",
    organization: "",
    dateStart: "",
    dateEnd: "",
    baseDescription: "",
    tags: parsedSkills,
    metrics: [],
  });
}

export function extractLedgerEntriesFromOnboarding(payload: OnboardingSeedInput): CareerEntryInput[] {
  const out: CareerEntryInput[] = [];
  pushOnboardingExperience(out, payload);
  pushOnboardingEducation(out, payload.education);
  pushOnboardingSkills(out, payload.keySkills);
  return out;
}

function makeCompiledSection(title: string, layout: "list" | "grid", items: Item[]): Section {
  return {
    id: createResumeId(),
    title,
    visible: true,
    content: { id: createResumeId(), layout, items },
  };
}

function buildExperienceItems(experience: CompiledLedgerCvPayload["experience"]): Item[] {
  const items: Item[] = [];
  for (const exp of experience) {
    items.push({ id: createResumeId(), visible: true, type: "heading", value: exp.title });
    if (exp.organization.trim().length > 0) {
      items.push({ id: createResumeId(), visible: true, type: "sub-heading", value: exp.organization });
    }
    if (exp.dateStart.trim().length > 0 || exp.dateEnd.trim().length > 0) {
      items.push({
        id: createResumeId(),
        visible: true,
        type: "date-range",
        value: {
          startDate: exp.dateStart.trim(),
          ...(exp.dateEnd.trim().length > 0 ? { endDate: exp.dateEnd.trim() } : {}),
        },
      });
    }
    const bulletText = exp.bullets
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => (line.startsWith("-") ? line : `- ${line}`))
      .join("\n");
    if (bulletText.length > 0) {
      items.push({ id: createResumeId(), visible: true, type: "description", value: bulletText });
    }
  }
  return items;
}

function buildProjectItems(projects: NonNullable<CompiledLedgerCvPayload["projects"]>): Item[] {
  const items: Item[] = [];
  for (const proj of projects) {
    items.push({ id: createResumeId(), visible: true, type: "heading", value: proj.name });
    if (proj.summary.trim().length > 0) {
      items.push({ id: createResumeId(), visible: true, type: "description", value: proj.summary.trim() });
    }
  }
  return items;
}

function buildEducationItems(education: NonNullable<CompiledLedgerCvPayload["education"]>): Item[] {
  const items: Item[] = [];
  for (const edu of education) {
    items.push({ id: createResumeId(), visible: true, type: "heading", value: edu.degree });
    if (edu.institution.trim().length > 0) {
      items.push({ id: createResumeId(), visible: true, type: "sub-heading", value: edu.institution });
    }
    if (edu.dateRange.trim().length > 0) {
      items.push({
        id: createResumeId(),
        visible: true,
        type: "date-range",
        value: { startDate: edu.dateRange.trim() },
      });
    }
  }
  return items;
}

function resolvePersonalHeader(personal: PersonalInfo | null, targetRole: string): PersonalInfo {
  const role = targetRole.trim();
  if (personal) {
    const existingRole = personal.jobTitle ?? "";
    return { ...personal, jobTitle: role.length > 0 ? role : existingRole };
  }
  return { fullName: "", ...(role ? { jobTitle: role } : {}), details: [] };
}

function buildCompiledSections(compiled: CompiledLedgerCvPayload, labels: CompiledSectionLabels): Section[] {
  const sections: Section[] = [];
  const summaryText = compiled.summary?.trim() ?? "";

  if (summaryText.length > 0) {
    sections.push(
      makeCompiledSection(labels.summary, "list", [
        { id: createResumeId(), visible: true, type: "description", value: summaryText },
      ]),
    );
  }
  if (compiled.experience.length > 0) {
    sections.push(makeCompiledSection(labels.experience, "list", buildExperienceItems(compiled.experience)));
  }
  if (compiled.projects && compiled.projects.length > 0) {
    sections.push(makeCompiledSection(labels.projects, "list", buildProjectItems(compiled.projects)));
  }
  if (compiled.skills.length > 0) {
    sections.push(
      makeCompiledSection(labels.skills, "list", [
        {
          id: createResumeId(),
          visible: true,
          type: "tags",
          value: { items: compiled.skills.slice(0, 30), display: "text" },
        },
      ]),
    );
  }
  if (compiled.education && compiled.education.length > 0) {
    sections.push(makeCompiledSection(labels.education, "list", buildEducationItems(compiled.education)));
  }
  return sections;
}

export function buildCompiledResumeData(
  compiled: CompiledLedgerCvPayload,
  personal: PersonalInfo | null,
  targetRole: string,
  template: string = DEFAULT_TEMPLATE,
  labels: CompiledSectionLabels = DEFAULT_SECTION_LABELS,
): { metadata: Resume["metadata"]; personal: Resume["personal"]; sections: Resume["sections"] } {
  return {
    metadata: createDefaultMetadata(template),
    personal: resolvePersonalHeader(personal, targetRole),
    sections: buildCompiledSections(compiled, labels),
  };
}
