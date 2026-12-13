import type { Item, Resume, Section } from "@/types/resume";
import { stripInlineFormatting } from "@/lib/inline-format";

interface JsonResumeBasics {
  name: string;
  label?: string;
  email?: string;
  phone?: string;
  url?: string;
  summary?: string;
  location?: { address: string };
  profiles?: { network: string; url: string }[];
}

interface JsonResumeEntry {
  name?: string;
  position?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
  url?: string;
}

function applyContactDetail(basics: JsonResumeBasics, item: Item): void {
  if (item.type === "email") basics.email ??= item.value;
  if (item.type === "phone") basics.phone ??= item.value;
  if (item.type === "location") basics.location ??= { address: item.value };
}

function applyPersonalDetail(
  basics: JsonResumeBasics,
  profiles: { network: string; url: string }[],
  item: Item,
): void {
  if (!item.visible) return;
  if (item.type === "link") {
    basics.url ??= item.value.url;
    profiles.push({ network: item.value.label || "Link", url: item.value.url });
    return;
  }
  applyContactDetail(basics, item);
}

function findSummaryText(sections: Section[]): string | undefined {
  const summarySec = sections.find((s) => s.visible && /summary|profile|about/i.test(s.title));
  const desc = summarySec?.content.items.find((i) => i.visible && i.type === "description");
  return desc?.type === "description" ? stripInlineFormatting(desc.value) : undefined;
}

function extractBasics(resume: Resume): JsonResumeBasics {
  const basics: JsonResumeBasics = { name: resume.personal.fullName };
  if (resume.personal.jobTitle) basics.label = resume.personal.jobTitle;

  const profiles: { network: string; url: string }[] = [];
  for (const item of resume.personal.details) {
    applyPersonalDetail(basics, profiles, item);
  }
  if (profiles.length > 0) basics.profiles = profiles;

  const summary = findSummaryText(resume.sections);
  if (summary) basics.summary = summary;
  return basics;
}

function splitBulletsAndSummary(raw: string): { summary?: string; highlights?: string[] } {
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const bullets: string[] = [];
  const prose: string[] = [];
  for (const line of lines) {
    const clean = stripInlineFormatting(line);
    if (/^[-•]\s+/.test(clean)) bullets.push(clean.replace(/^[-•]\s+/, ""));
    else prose.push(clean);
  }
  return {
    ...(prose.length > 0 ? { summary: prose.join(" ") } : {}),
    ...(bullets.length > 0 ? { highlights: bullets } : {}),
  };
}

function groupSectionEntries(items: Item[]): JsonResumeEntry[] {
  const entries: JsonResumeEntry[] = [];
  let current: JsonResumeEntry | null = null;

  const ensureCurrent = (): JsonResumeEntry => {
    if (!current) {
      current = {};
      entries.push(current);
    }
    return current;
  };

  for (const item of items) {
    if (!item.visible) continue;
    if (item.type === "heading") {
      current = { position: item.value };
      entries.push(current);
    } else if (item.type === "sub-heading") {
      ensureCurrent().name = item.value;
    } else if (item.type === "date-range") {
      const target = ensureCurrent();
      target.startDate = item.value.startDate;
      if (item.value.endDate) target.endDate = item.value.endDate;
    } else if (item.type === "description") {
      Object.assign(ensureCurrent(), splitBulletsAndSummary(item.value));
    } else if (item.type === "link") {
      ensureCurrent().url = item.value.url;
    }
  }
  return entries;
}

function extractSkills(sections: Section[]): { name: string; keywords: string[] }[] {
  const skills: { name: string; keywords: string[] }[] = [];
  for (const sec of sections) {
    if (!sec.visible || !/skill|tech|competenc/i.test(sec.title)) continue;
    for (const item of sec.content.items) {
      if (item.visible && item.type === "tags" && item.value.items.length > 0) {
        skills.push({ name: item.value.name ?? sec.title, keywords: item.value.items });
      }
    }
  }
  return skills;
}

export function serializeResumeToJsonResume(resume: Resume): string {
  const visible = resume.sections.filter((s) => s.visible);
  const workSec = visible.find((s) => /experience|employment|work/i.test(s.title));
  const eduSec = visible.find((s) => /education|academic/i.test(s.title));
  const projSec = visible.find((s) => /project/i.test(s.title));

  const payload = {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: extractBasics(resume),
    work: workSec ? groupSectionEntries(workSec.content.items) : [],
    education: eduSec
      ? groupSectionEntries(eduSec.content.items).map((e) => ({
          institution: e.name ?? e.position ?? "",
          area: e.position ?? "",
          startDate: e.startDate ?? "",
          endDate: e.endDate ?? "",
        }))
      : [],
    projects: projSec ? groupSectionEntries(projSec.content.items) : [],
    skills: extractSkills(visible),
  };

  return JSON.stringify(payload, null, 2);
}
