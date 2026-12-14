import type { Item, PersonalInfo, Resume, Section, StringItemType } from "@/types/resume";
import { createDefaultMetadata, createResumeId } from "./defaults";
import { isLinkedInPdfText, parseLinkedInPdfText } from "./linkedin-parser";

export interface ImportedResumeDraft {
  title: string;
  data: {
    metadata: Resume["metadata"];
    personal: PersonalInfo;
    sections: Section[];
  };
}

export function makeStringItem(type: StringItemType, value: string): Item {
  return { id: createResumeId(), visible: true, type, value: value.trim() };
}

export function makeDateRangeItem(startDate: string, endDate?: string): Item {
  return {
    id: createResumeId(),
    visible: true,
    type: "date-range",
    value: endDate && !/^present|current|now$/i.test(endDate.trim())
      ? { startDate: startDate.trim(), endDate: endDate.trim() }
      : { startDate: startDate.trim() },
  };
}

export function makeLinkItem(label: string, url: string): Item {
  return {
    id: createResumeId(),
    visible: true,
    type: "link",
    value: { label: label.trim() || url.trim(), url: url.trim() },
  };
}

export function makeTagsItem(items: string[], name?: string): Item {
  return {
    id: createResumeId(),
    visible: true,
    type: "tags",
    value: {
      ...(name ? { name: name.trim() } : {}),
      items: items.map((s) => s.trim()).filter(Boolean).slice(0, 50),
      display: "pill",
    },
  };
}

export function makeSection(title: string, items: Item[]): Section {
  return {
    id: createResumeId(),
    title: title.trim() || "Section",
    visible: true,
    content: { id: createResumeId(), layout: "list", items },
  };
}

const SECTION_HEADING_MAP: Record<string, string> = {
  summary: "Summary",
  "professional summary": "Summary",
  profile: "Summary",
  about: "Summary",
  objective: "Summary",
  experience: "Experience",
  "work experience": "Experience",
  "professional experience": "Experience",
  employment: "Experience",
  "employment history": "Experience",
  education: "Education",
  "academic background": "Education",
  skills: "Skills",
  "technical skills": "Skills",
  "core competencies": "Skills",
  technologies: "Skills",
  projects: "Projects",
  "selected projects": "Projects",
  certifications: "Certifications",
  certificates: "Certifications",
  awards: "Awards",
  languages: "Languages",
  publications: "Publications",
  volunteer: "Volunteer",
};

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/;
const URL_RE = /(?:https?:\/\/|www\.|linkedin\.com\/in\/|github\.com\/)[^\s|,;)]+/i;

function matchSectionHeading(line: string): string | null {
  const cleaned = line.replace(/[:\-_=*#]+/g, "").trim().toLowerCase();
  return SECTION_HEADING_MAP[cleaned] ?? null;
}

function addIfUnique(seen: Set<string>, key: string, details: Item[], item: Item): boolean {
  if (seen.has(key)) return false;
  seen.add(key);
  details.push(item);
  return true;
}

function tryAddUrlContact(line: string, seen: Set<string>, details: Item[]): boolean {
  const url = URL_RE.exec(line)?.[0];
  if (!url) return false;
  const href = url.startsWith("http") ? url : `https://${url}`;
  return addIfUnique(seen, `u:${url}`, details, makeLinkItem(url.replace(/^https?:\/\//i, ""), href));
}

function tryAddPhoneContact(line: string, seen: Set<string>, details: Item[]): boolean {
  const phone = PHONE_RE.exec(line)?.[0];
  if (!phone || phone.replace(/\D/g, "").length < 7) return false;
  return addIfUnique(seen, `p:${phone}`, details, makeStringItem("phone", phone));
}

function extractLineContacts(line: string, seen: Set<string>, details: Item[]): boolean {
  const email = EMAIL_RE.exec(line)?.[0];
  const addedEmail = email ? addIfUnique(seen, `e:${email}`, details, makeStringItem("email", email)) : false;
  const addedUrl = tryAddUrlContact(line, seen, details);
  const addedPhone = tryAddPhoneContact(line, seen, details);
  return addedEmail || addedUrl || addedPhone;
}

function extractPersonalFromHeaderLines(lines: string[]): PersonalInfo {
  const details: Item[] = [];
  let fullName = "";
  let jobTitle = "";
  const seen = new Set<string>();

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || extractLineContacts(line, seen, details)) continue;
    if (!fullName && line.length <= 80) {
      fullName = line;
    } else if (!jobTitle && line.length <= 100) {
      jobTitle = line;
    }
  }

  return {
    fullName,
    ...(jobTitle ? { jobTitle } : {}),
    details: details.slice(0, 10),
  };
}

function buildSectionFromTextLines(title: string, lines: string[]): Section | null {
  const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return null;

  if (title === "Skills" || title === "Languages") {
    const tokens = nonEmpty
      .join(",")
      .split(/[,|•·;]+/)
      .map((s) => s.replace(/^[-*]\s*/, "").trim())
      .filter((s) => s.length > 0 && s.length <= 60);
    if (tokens.length > 0) {
      return makeSection(title, [makeTagsItem(tokens)]);
    }
  }

  const normalized = nonEmpty.map((l) => l.replace(/^[•·▪◦●]\s*/, "- ")).join("\n");
  return makeSection(title, [makeStringItem("description", normalized.slice(0, 2900))]);
}

function splitPlainTextBuckets(lines: string[]): {
  headerLines: string[];
  buckets: { title: string; lines: string[] }[];
} {
  const headerLines: string[] = [];
  const buckets: { title: string; lines: string[] }[] = [];
  let activeBucket: { title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const heading = line.length <= 42 ? matchSectionHeading(line) : null;
    if (heading) {
      activeBucket = { title: heading, lines: [] };
      buckets.push(activeBucket);
    } else if (activeBucket) {
      activeBucket.lines.push(line);
    } else if (line) {
      headerLines.push(line);
    }
  }
  return { headerLines, buckets };
}

export function parsePlainTextToResume(rawText: string, fallbackTitle: string): ImportedResumeDraft {
  if (isLinkedInPdfText(rawText)) {
    return parseLinkedInPdfText(rawText, fallbackTitle);
  }
  const lines = rawText.replace(/\r\n/g, "\n").split("\n").map((l) => l.trim());
  const { headerLines, buckets } = splitPlainTextBuckets(lines);
  const personal = extractPersonalFromHeaderLines(headerLines.slice(0, 8));
  const sections = buckets
    .map((bucket) => buildSectionFromTextLines(bucket.title, bucket.lines))
    .filter((sec): sec is Section => sec !== null);

  if (sections.length === 0 && rawText.trim().length > 0) {
    sections.push(makeSection("Summary", [makeStringItem("description", rawText.trim().slice(0, 2900))]));
  }

  const title = (personal.fullName ? `${personal.fullName} Resume` : fallbackTitle || "Imported Resume").slice(0, 100);
  return {
    title,
    data: { metadata: createDefaultMetadata("modern"), personal, sections: sections.slice(0, 20) },
  };
}

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i] ?? "";
    const next = line[i + 1];
    if (ch === "\"" && inQuotes && next === "\"") {
      current += "\"";
      i += 1;
    } else if (ch === "\"") {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function resolveCsvColumns(headers: string[]): Record<string, number> {
  const norm = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const findCol = (names: string[]): number => norm.findIndex((h) => names.includes(h));
  return {
    section: findCol(["section", "category", "type", "group"]),
    title: findCol(["title", "role", "position", "name", "heading", "degree"]),
    subtitle: findCol(["subtitle", "company", "organization", "school", "institution", "subheading"]),
    startDate: findCol(["startdate", "start", "from", "date"]),
    endDate: findCol(["enddate", "end", "to"]),
    description: findCol(["description", "summary", "details", "highlights", "value", "notes", "items"]),
    url: findCol(["url", "link", "website"]),
  };
}

function appendCsvPersonalField(personal: PersonalInfo, label: string, value: string): void {
  const key = label.toLowerCase();
  if (key.includes("name")) { personal.fullName = value; return; }
  if (/title|headline|role/.test(key)) { personal.jobTitle = value; return; }
  if (key.includes("email")) { personal.details.push(makeStringItem("email", value)); return; }
  if (key.includes("phone")) { personal.details.push(makeStringItem("phone", value)); return; }
  if (/location|city/.test(key)) { personal.details.push(makeStringItem("location", value)); return; }
  if (/url|link|website/.test(key)) personal.details.push(makeLinkItem(label, value));
}

interface CsvEntryRow {
  section: string;
  title: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  description: string;
  url: string;
}

function appendCsvSkillRow(items: Item[], row: CsvEntryRow): boolean {
  const source = row.description || row.title;
  const rawList = source.split(/[,;|]+/).map((s) => s.trim()).filter(Boolean);
  if (rawList.length === 0) return false;
  items.push(makeTagsItem(rawList, row.description && row.title ? row.title : undefined));
  return true;
}

function appendCsvSectionItems(items: Item[], row: CsvEntryRow, isSkills: boolean): void {
  if (isSkills && appendCsvSkillRow(items, row)) return;
  if (row.title) items.push(makeStringItem("heading", row.title));
  if (row.subtitle) items.push(makeStringItem("sub-heading", row.subtitle));
  if (row.startDate) items.push(makeDateRangeItem(row.startDate, row.endDate));
  if (row.description) items.push(makeStringItem("description", row.description.replace(/\s*;\s*/g, "\n- ")));
  if (row.url) items.push(makeLinkItem(row.title || row.url, row.url));
}

function readCsvEntryRow(cells: string[], cols: Record<string, number>): CsvEntryRow {
  const cell = (idx: number | undefined): string =>
    idx !== undefined && idx >= 0 ? (cells[idx] ?? "").trim() : "";
  return {
    section: cell(cols.section) || "Experience",
    title: cell(cols.title),
    subtitle: cell(cols.subtitle),
    startDate: cell(cols.startDate),
    endDate: cell(cols.endDate),
    description: cell(cols.description),
    url: cell(cols.url),
  };
}

function ingestCsvRow(row: CsvEntryRow, personal: PersonalInfo, sectionMap: Map<string, Item[]>): void {
  if (/^(personal|header|contact|profile)$/i.test(row.section)) {
    const value = row.description || row.subtitle || row.url;
    if (row.title && value) appendCsvPersonalField(personal, row.title, value);
    return;
  }
  const bucket = sectionMap.get(row.section) ?? [];
  appendCsvSectionItems(bucket, row, /^skills|languages$/i.test(row.section));
  sectionMap.set(row.section, bucket);
}

export function parseCsvToResume(csvText: string, fallbackTitle: string): ImportedResumeDraft {
  const lines = csvText.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return parsePlainTextToResume(csvText, fallbackTitle);

  const cols = resolveCsvColumns(parseCsvRow(lines[0] ?? ""));
  const personal: PersonalInfo = { fullName: "", details: [] };
  const sectionMap = new Map<string, Item[]>();

  for (const rawLine of lines.slice(1)) {
    ingestCsvRow(readCsvEntryRow(parseCsvRow(rawLine), cols), personal, sectionMap);
  }

  const sections = [...sectionMap.entries()]
    .filter(([, items]) => items.length > 0)
    .map(([title, items]) => makeSection(title, items));

  const resolvedTitle = personal.fullName ? `${personal.fullName} Resume` : fallbackTitle || "Imported CSV Resume";
  return {
    title: resolvedTitle.slice(0, 100),
    data: { metadata: createDefaultMetadata("modern"), personal, sections: sections.slice(0, 20) },
  };
}
