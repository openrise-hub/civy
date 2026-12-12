import type { Item, Resume, Section } from "@/types/resume";
import { isStringItem } from "@/lib/resume-helpers";

export type ReadinessKey = "personal" | "summary" | "experience" | "education" | "skills";

export interface ReadinessCheck {
  key: ReadinessKey;
  label: string;
  done: boolean;
  actionTarget: string;
  presetType?: "summary" | "experience" | "education" | "skills";
}

export interface ResumeReadiness {
  completed: number;
  total: number;
  percent: number;
  wordCount: number;
  isBlank: boolean;
  checks: ReadinessCheck[];
}

function extractItemText(item: Item): string {
  if (!item.visible) return "";
  if (isStringItem(item)) return item.value;
  if (item.type === "link") return item.value.label || item.value.url;
  if (item.type === "tags") return item.value.items.join(" ");
  if (item.type === "rating") return item.value.label;
  return "";
}

function itemHasContent(item: Item): boolean {
  if (!item.visible) return false;
  if (item.type === "date-range") return item.value.startDate.trim().length > 0;
  if (item.type === "image") return item.value.url.trim().length > 0;
  return extractItemText(item).trim().length > 0;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function findMatchingSection(sections: Section[], pattern: RegExp): Section | undefined {
  return sections.find((s) => s.visible && pattern.test(s.title));
}

function sectionHasRealContent(section: Section | undefined): boolean {
  return section ? section.content.items.some(itemHasContent) : false;
}

function countResumeWords(resume: Resume): number {
  let total = countWords(`${resume.personal.fullName} ${resume.personal.jobTitle ?? ""}`);
  for (const d of resume.personal.details) total += countWords(extractItemText(d));
  for (const s of resume.sections) {
    if (!s.visible) continue;
    for (const item of s.content.items) total += countWords(extractItemText(item));
  }
  return total;
}

function isResumeBlank(resume: Resume): boolean {
  return (
    resume.personal.fullName.trim().length === 0 &&
    (resume.personal.jobTitle?.trim().length ?? 0) === 0 &&
    resume.personal.details.length === 0 &&
    resume.sections.length === 0
  );
}

function buildSectionCheck(
  key: "summary" | "experience" | "education" | "skills",
  label: string,
  section: Section | undefined,
): ReadinessCheck {
  return {
    key,
    label,
    done: sectionHasRealContent(section),
    actionTarget: section?.id ?? `add:${key}`,
    presetType: key,
  };
}

export function computeResumeReadiness(resume: Resume): ResumeReadiness {
  const hasPersonal =
    resume.personal.fullName.trim().length > 0 &&
    resume.personal.details.some(itemHasContent);

  const summarySec = findMatchingSection(resume.sections, /summary|profile|about|objective/i);
  const expSec = findMatchingSection(resume.sections, /experience|work|employment|career/i);
  const eduSec = findMatchingSection(resume.sections, /education|academic|university|school/i);
  const skillSec =
    findMatchingSection(resume.sections, /skill|tech|competenc|tool/i) ??
    resume.sections.find((s) => s.visible && s.content.items.some((i) => i.type === "tags"));

  const checks: ReadinessCheck[] = [
    { key: "personal", label: "Contact & name", done: hasPersonal, actionTarget: "personal" },
    buildSectionCheck("summary", "Summary", summarySec),
    buildSectionCheck("experience", "Experience", expSec),
    buildSectionCheck("education", "Education", eduSec),
    buildSectionCheck("skills", "Skills", skillSec),
  ];

  const completed = checks.filter((c) => c.done).length;
  return {
    completed,
    total: checks.length,
    percent: Math.round((completed / checks.length) * 100),
    wordCount: countResumeWords(resume),
    isBlank: isResumeBlank(resume),
    checks,
  };
}
