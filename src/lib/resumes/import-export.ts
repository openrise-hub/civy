import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import type { Item, PersonalInfo, Resume, Section } from "@/types/resume";
import { applyDeclarativeDesignToMetadata } from "./declarative-design";
import { createDefaultMetadata } from "./defaults";
import { hydrateResumeFromRecord } from "./hydrate";
import {
  type ImportedResumeDraft,
  makeDateRangeItem,
  makeLinkItem,
  makeSection,
  makeStringItem,
  makeTagsItem,
  parseCsvToResume,
  parsePlainTextToResume,
} from "./import-text";

export type { ImportedResumeDraft };
export { parsePlainTextToResume };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(asString).filter(Boolean);
}

export function serializeResumeToJson(resume: Resume): string {
  return JSON.stringify(
    {
      format: "civy-resume",
      version: 1,
      title: resume.title,
      metadata: resume.metadata,
      personal: resume.personal,
      sections: resume.sections,
    },
    null,
    2,
  );
}

export function serializeResumeToYaml(resume: Resume): string {
  return stringifyYaml({
    format: "civy-resume",
    version: 1,
    title: resume.title,
    metadata: resume.metadata,
    personal: resume.personal,
    sections: resume.sections,
  });
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function firstString(entry: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const val = asString(entry[key]);
    if (val) return val;
  }
  return "";
}

function buildEntryItems(entry: Record<string, unknown>): Item[] {
  const items: Item[] = [];
  const heading = firstString(entry, ["position", "role", "title", "degree", "studyType", "name"]);
  const sub = firstString(entry, ["company", "institution", "organization", "area", "awarder", "issuer"]);
  const start = firstString(entry, ["startDate", "start_date", "date"]);
  const end = firstString(entry, ["endDate", "end_date"]);
  const location = asString(entry.location);
  const url = firstString(entry, ["url", "website"]);
  const summary = firstString(entry, ["summary", "description"]);
  const highlights = asStringArray(entry.highlights);

  if (heading) items.push(makeStringItem("heading", heading));
  if (sub && sub !== heading) items.push(makeStringItem("sub-heading", sub));
  if (location) items.push(makeStringItem("location", location));
  if (start) items.push(makeDateRangeItem(start, end));
  const lines = [
    ...(summary ? [summary] : []),
    ...highlights.map((h) => (h.startsWith("-") ? h : `- ${h}`)),
  ];
  if (lines.length > 0) items.push(makeStringItem("description", lines.join("\n")));
  if (url) items.push(makeLinkItem(heading || url, url));
  return items;
}

function parseJsonResumeSkills(rawSkills: unknown): Section | null {
  if (!Array.isArray(rawSkills)) return null;
  const items: Item[] = [];
  for (const entry of rawSkills) {
    if (!isRecord(entry)) continue;
    const keywords = asStringArray(entry.keywords);
    const name = asString(entry.name);
    if (keywords.length > 0) {
      items.push(makeTagsItem(keywords, name || undefined));
    } else if (name) {
      items.push(makeTagsItem([name]));
    }
  }
  return items.length > 0 ? makeSection("Skills", items) : null;
}

function appendJsonResumeLocationAndProfiles(basics: Record<string, unknown>, details: Item[]): void {
  if (isRecord(basics.location)) {
    const loc = [asString(basics.location.city), asString(basics.location.region), asString(basics.location.countryCode)]
      .filter(Boolean)
      .join(", ");
    if (loc) details.push(makeStringItem("location", loc));
  }
  if (!Array.isArray(basics.profiles)) return;
  for (const p of basics.profiles) {
    if (!isRecord(p)) continue;
    const pUrl = asString(p.url);
    if (pUrl) details.push(makeLinkItem(firstString(p, ["network", "username"]) || pUrl, pUrl));
  }
}

function parseJsonResumeBasics(basics: Record<string, unknown>): {
  personal: PersonalInfo;
  summarySection: Section | null;
} {
  const details: Item[] = [];
  const email = asString(basics.email);
  const phone = asString(basics.phone);
  const url = firstString(basics, ["url", "website"]);
  if (email) details.push(makeStringItem("email", email));
  if (phone) details.push(makeStringItem("phone", phone));
  if (url) details.push(makeLinkItem(url.replace(/^https?:\/\//i, ""), url));
  appendJsonResumeLocationAndProfiles(basics, details);

  const jobTitle = asString(basics.label);
  const summary = asString(basics.summary);
  return {
    personal: {
      fullName: asString(basics.name),
      ...(jobTitle ? { jobTitle } : {}),
      details: details.slice(0, 12),
    },
    summarySection: summary ? makeSection("Summary", [makeStringItem("description", summary)]) : null,
  };
}

function parseJsonResumeObject(root: Record<string, unknown>, fallbackTitle: string): ImportedResumeDraft {
  const basics = isRecord(root.basics) ? root.basics : {};
  const { personal, summarySection } = parseJsonResumeBasics(basics);
  const sections: Section[] = summarySection ? [summarySection] : [];

  const listKeys: [string, string][] = [
    ["work", "Experience"],
    ["education", "Education"],
    ["projects", "Projects"],
    ["volunteer", "Volunteer"],
    ["certificates", "Certifications"],
    ["awards", "Awards"],
    ["publications", "Publications"],
  ];

  for (const [key, label] of listKeys) {
    const arr = root[key];
    if (!Array.isArray(arr)) continue;
    const items = arr.filter(isRecord).flatMap(buildEntryItems);
    if (items.length > 0) sections.push(makeSection(label, items));
  }

  const skillsSec = parseJsonResumeSkills(root.skills);
  if (skillsSec) sections.push(skillsSec);

  const title = (personal.fullName ? `${personal.fullName} Resume` : fallbackTitle || "Imported Resume").slice(0, 100);
  return { title, data: { metadata: createDefaultMetadata(), personal, sections: sections.slice(0, 20) } };
}

function parseDeclarativeYamlEntry(entry: unknown): Item[] {
  if (typeof entry === "string") {
    return [makeStringItem("description", entry)];
  }
  if (!isRecord(entry)) return [];
  const label = asString(entry.label);
  const rawDetails = entry.details;
  if (label && Array.isArray(rawDetails)) {
    const list = asStringArray(rawDetails);
    if (list.length > 0) return [makeTagsItem(list, label)];
  }
  const details = asString(rawDetails);
  if (label && details) {
    const parts = details.split(/[,|;]+/).map((s) => s.trim()).filter(Boolean);
    return parts.length > 1
      ? [makeTagsItem(parts, label)]
      : [makeStringItem("heading", label), makeStringItem("description", details)];
  }
  return buildEntryItems(entry);
}

function appendCustomLinks(rawLinks: unknown, details: Item[]): void {
  if (!Array.isArray(rawLinks)) return;
  for (const item of rawLinks) {
    if (!isRecord(item)) continue;
    const url = asString(item.url);
    if (url) details.push(makeLinkItem(asString(item.label) || url, url));
  }
}

function appendSocialNetworks(rawNetworks: unknown, details: Item[]): void {
  if (!Array.isArray(rawNetworks)) return;
  for (const s of rawNetworks) {
    if (!isRecord(s)) continue;
    const network = asString(s.network);
    const username = asString(s.username);
    if (!network || !username) continue;
    const href = network.toLowerCase() === "github"
      ? `https://github.com/${username}`
      : `https://linkedin.com/in/${username}`;
    details.push(makeLinkItem(`${network}: ${username}`, href));
  }
}

function appendDeclarativeSocialLinks(cv: Record<string, unknown>, details: Item[]): void {
  appendCustomLinks(cv.links, details);
  appendSocialNetworks(cv.social_networks, details);
}

function extractDeclarativeYamlDetails(cv: Record<string, unknown>): Item[] {
  const details: Item[] = [];
  const simple: [string, "email" | "phone" | "location"][] = [
    ["email", "email"],
    ["phone", "phone"],
    ["location", "location"],
  ];
  for (const [key, type] of simple) {
    const val = asString(cv[key]);
    if (val) details.push(makeStringItem(type, val));
  }
  const website = asString(cv.website);
  if (website) details.push(makeLinkItem(website.replace(/^https?:\/\//i, ""), website));
  appendDeclarativeSocialLinks(cv, details);
  return details.slice(0, 12);
}

function extractDeclarativeYamlSections(rawSections: unknown): Section[] {
  if (!isRecord(rawSections)) return [];
  const sections: Section[] = [];
  for (const [secTitle, entries] of Object.entries(rawSections)) {
    if (!Array.isArray(entries)) continue;
    const items = entries.flatMap(parseDeclarativeYamlEntry);
    if (items.length > 0) sections.push(makeSection(secTitle.replace(/_/g, " "), items));
  }
  return sections.slice(0, 20);
}

function parseDeclarativeYamlObject(
  cv: Record<string, unknown>,
  designRaw: unknown,
  fallbackTitle: string,
): ImportedResumeDraft {
  const fullName = asString(cv.name);
  const jobTitle = asString(cv.headline);
  const title = (fullName ? `${fullName} Resume` : fallbackTitle || "Imported Resume").slice(0, 100);
  const baseMetadata = createDefaultMetadata();
  return {
    title,
    data: {
      metadata: applyDeclarativeDesignToMetadata(baseMetadata, designRaw),
      personal: { fullName, ...(jobTitle ? { jobTitle } : {}), details: extractDeclarativeYamlDetails(cv) },
      sections: extractDeclarativeYamlSections(cv.sections),
    },
  };
}

function parseStructuredObject(parsed: unknown, fallbackTitle: string): ImportedResumeDraft | null {
  if (!isRecord(parsed)) return null;

  if (isRecord(parsed.personal) && Array.isArray(parsed.sections)) {
    const hydrated = hydrateResumeFromRecord({
      id: "",
      title: asString(parsed.title) || fallbackTitle || "Imported Resume",
      isPublic: false,
      data: parsed,
      migrateLegacy: true,
    });
    return {
      title: hydrated.title.slice(0, 100),
      data: {
        metadata: hydrated.metadata,
        personal: hydrated.personal,
        sections: hydrated.sections,
      },
    };
  }

  if (isRecord(parsed.cv)) {
    return parseDeclarativeYamlObject(parsed.cv, parsed.design, fallbackTitle);
  }

  if (isRecord(parsed.basics) || Array.isArray(parsed.work) || Array.isArray(parsed.education)) {
    return parseJsonResumeObject(parsed, fallbackTitle);
  }

  return null;
}

function parseStructuredText(
  ext: string,
  text: string,
  fallbackTitle: string,
): { ok: true; draft: ImportedResumeDraft } | { ok: false; error: string } {
  try {
    const parsed: unknown = ext === "json" ? JSON.parse(text) : parseYaml(text);
    const structured = parseStructuredObject(parsed, fallbackTitle);
    if (structured) return { ok: true, draft: structured };
    return { ok: false, error: "Unsupported structure. Expected Civy YAML, Civy JSON, or JSON Resume fields." };
  } catch {
    return { ok: false, error: `Could not parse ${ext.toUpperCase()} syntax` };
  }
}

export function parseImportedResumeFile(input: {
  filename: string;
  text: string;
}): { ok: true; draft: ImportedResumeDraft } | { ok: false; error: string } {
  const trimmed = input.text.trim();
  if (!trimmed) return { ok: false, error: "File is empty" };

  const ext = input.filename.toLowerCase().split(".").pop() ?? "";
  const cleanedName = input.filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  const fallbackTitle = cleanedName || "Imported Resume";

  if (ext === "csv") return { ok: true, draft: parseCsvToResume(trimmed, fallbackTitle) };
  if (ext === "json" || ext === "yaml" || ext === "yml") {
    return parseStructuredText(ext, trimmed, fallbackTitle);
  }
  return { ok: true, draft: parsePlainTextToResume(trimmed, fallbackTitle) };
}
