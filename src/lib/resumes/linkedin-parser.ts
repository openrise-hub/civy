import type { Item, PersonalInfo, Section } from "@/types/resume";
import { createDefaultMetadata } from "./defaults";
import {
  type ImportedResumeDraft,
  makeDateRangeItem,
  makeLinkItem,
  makeSection,
  makeStringItem,
  makeTagsItem,
} from "./import-text";

const PAGE_FOOTER_RE = /^page\s+\d+\s+of\s+\d+$/i;
const LINKEDIN_MARKER_RE = /\(linkedin\)|linkedin\.com\/in\/|top skills/i;
const DATE_RANGE_LINE_RE =
  /^((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4})\s*[-–]\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4}|Present|Current)(?:\s*\([^)]+\))?$/i;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/;
const URL_RE = /(?:https?:\/\/|www\.|linkedin\.com\/in\/|github\.com\/)[^\s|,;)]+/i;

const LINKEDIN_HEADERS: Record<string, string> = {
  contact: "Contact",
  "top skills": "Skills",
  languages: "Languages",
  certifications: "Certifications",
  "honors-awards": "Awards",
  summary: "Summary",
  experience: "Experience",
  education: "Education",
};

export function isLinkedInPdfText(rawText: string): boolean {
  const hasMarker = LINKEDIN_MARKER_RE.test(rawText);
  const hasCoreSections = /\bExperience\b/i.test(rawText) && /\bEducation\b/i.test(rawText);
  return hasMarker && hasCoreSections;
}

function matchContactItem(line: string): { key: string; item: Item } | null {
  const email = EMAIL_RE.exec(line)?.[0];
  if (email) return { key: `e:${email}`, item: makeStringItem("email", email) };

  const url = URL_RE.exec(line)?.[0];
  if (url) {
    const href = url.startsWith("http") ? url : `https://${url}`;
    return { key: `u:${url}`, item: makeLinkItem(url.replace(/^https?:\/\//i, ""), href) };
  }

  const phone = PHONE_RE.exec(line)?.[0];
  if (phone && phone.replace(/\D/g, "").length >= 7) {
    return { key: `p:${phone}`, item: makeStringItem("phone", phone) };
  }
  return null;
}

function parseLinkedInContactLines(lines: string[]): Item[] {
  const details: Item[] = [];
  const seen = new Set<string>();

  for (const raw of lines) {
    const line = raw.replace(/\s*\(LinkedIn\)\s*/gi, "").trim();
    const matched = line ? matchContactItem(line) : null;
    if (matched && !seen.has(matched.key)) {
      seen.add(matched.key);
      details.push(matched.item);
    }
  }
  return details.slice(0, 10);
}

function classifyExperienceLine(
  lines: string[],
  index: number,
  line: string,
): "sub-heading" | "heading" | "description" {
  if (DATE_RANGE_LINE_RE.test(lines[index + 2] ?? "") && line.length <= 90) return "sub-heading";
  if (DATE_RANGE_LINE_RE.test(lines[index + 1] ?? "") && line.length <= 100) return "heading";
  return "description";
}

function buildExperienceItems(lines: string[]): Item[] {
  const items: Item[] = [];
  let pendingDesc: string[] = [];

  const flushDesc = (): void => {
    if (pendingDesc.length === 0) return;
    const text = pendingDesc.map((l) => l.replace(/^[•·▪◦●]\s*/, "- ")).join("\n");
    items.push(makeStringItem("description", text.slice(0, 2900)));
    pendingDesc = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const dateMatch = DATE_RANGE_LINE_RE.exec(line);
    if (dateMatch) {
      flushDesc();
      items.push(makeDateRangeItem(dateMatch[1] ?? "", dateMatch[2]));
      continue;
    }

    const kind = classifyExperienceLine(lines, i, line);
    if (kind === "description") {
      if (line.length > 0) pendingDesc.push(line);
    } else {
      flushDesc();
      items.push(makeStringItem(kind, line));
    }
  }

  flushDesc();
  return items;
}

function splitLinkedInBuckets(rawLines: string[]): {
  leadLines: string[];
  buckets: Map<string, string[]>;
} {
  const leadLines: string[] = [];
  const buckets = new Map<string, string[]>();
  let activeKey: string | null = null;

  for (const raw of rawLines) {
    const line = raw.trim();
    if (!line || PAGE_FOOTER_RE.test(line)) continue;
    const mapped = LINKEDIN_HEADERS[line.toLowerCase()];
    if (mapped) {
      activeKey = mapped;
      if (!buckets.has(mapped)) buckets.set(mapped, []);
      continue;
    }
    if (activeKey) buckets.get(activeKey)?.push(line);
    else leadLines.push(line);
  }

  return { leadLines, buckets };
}

function buildLinkedInSections(buckets: Map<string, string[]>): Section[] {
  const sections: Section[] = [];
  const summaryLines = buckets.get("Summary") ?? [];
  if (summaryLines.length > 0) {
    sections.push(makeSection("Summary", [makeStringItem("description", summaryLines.join(" ").slice(0, 2900))]));
  }

  for (const key of ["Experience", "Education"] as const) {
    const items = buildExperienceItems(buckets.get(key) ?? []);
    if (items.length > 0) sections.push(makeSection(key, items));
  }

  for (const tagKey of ["Skills", "Languages", "Certifications", "Awards"] as const) {
    const list = (buckets.get(tagKey) ?? []).filter((l) => l.length <= 80);
    if (list.length > 0) sections.push(makeSection(tagKey, [makeTagsItem(list)]));
  }
  return sections.slice(0, 20);
}

export function parseLinkedInPdfText(rawText: string, fallbackTitle: string): ImportedResumeDraft {
  const { leadLines, buckets } = splitLinkedInBuckets(rawText.replace(/\r\n/g, "\n").split("\n"));
  const cleanLead = leadLines.filter((l) => l.length > 1 && l.length <= 120);
  const fullName = cleanLead[0] ?? "";
  const jobTitle = cleanLead[1] ?? "";
  const location = cleanLead[2]?.includes(",") ? cleanLead[2] : "";

  const details = parseLinkedInContactLines(buckets.get("Contact") ?? []);
  if (location) details.push(makeStringItem("location", location));

  const personal: PersonalInfo = {
    fullName,
    ...(jobTitle ? { jobTitle } : {}),
    details: details.slice(0, 10),
  };

  const title = (fullName ? `${fullName} (LinkedIn)` : fallbackTitle || "LinkedIn Resume").slice(0, 100);
  return {
    title,
    data: {
      metadata: createDefaultMetadata("modern"),
      personal,
      sections: buildLinkedInSections(buckets),
    },
  };
}
