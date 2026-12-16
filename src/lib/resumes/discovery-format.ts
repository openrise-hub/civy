import type { Item, Resume } from "@/types/resume";
import type { DiscoveryMeta } from "./discovery-schema";
import { redactInlinePii, sanitizeForPublicDiscovery } from "./public-sanitizer";

export interface ExtractedDiscoverySummary {
  fullName: string;
  headline: string;
  skills: string[];
  publicLinks: { label: string; url: string }[];
  sectionBlocks: { title: string; lines: string[] }[];
  experienceCount: number;
}

function formatDateRangeLine(value: { startDate: string; endDate?: string | undefined }): string {
  return value.endDate ? `_${value.startDate} - ${value.endDate}_` : `_${value.startDate}_`;
}

function formatSectionItemLine(item: Item): string | null {
  if (item.type === "heading") return `### ${item.value.trim()}`;
  if (item.type === "sub-heading") return `**${item.value.trim()}**`;
  if (item.type === "description") return item.value.trim();
  if (item.type === "date-range") return formatDateRangeLine(item.value);
  if (item.type === "tags") {
    return item.value.items.length > 0 ? item.value.items.join(", ") : null;
  }
  if (item.type === "link") return `${item.value.label}: ${item.value.url}`;
  return null;
}

function addTagsFromItem(item: Item, skills: Set<string>): void {
  if (item.type !== "tags") return;
  for (const tag of item.value.items) {
    const cleaned = redactInlinePii(tag).trim();
    if (cleaned) skills.add(cleaned);
  }
}

function collectSkillsFromSections(resume: Resume): string[] {
  const skills = new Set<string>();
  for (const section of resume.sections) {
    for (const item of section.content.items) {
      addTagsFromItem(item, skills);
    }
  }
  return Array.from(skills).slice(0, 32);
}

export function extractDiscoverySummary(
  rawResume: Resume,
  meta: DiscoveryMeta,
): ExtractedDiscoverySummary {
  const safe = sanitizeForPublicDiscovery(rawResume);
  const fullName = safe.personal.fullName.trim() || safe.title.trim() || "Candidate Profile";
  const headline =
    redactInlinePii(meta.headline).trim() ||
    (safe.personal.jobTitle ?? "").trim() ||
    safe.title.trim();

  const publicLinks = safe.personal.details
    .filter((d) => d.type === "link")
    .map((d) => ({ label: d.value.label || "Link", url: d.value.url }));

  const sectionBlocks: { title: string; lines: string[] }[] = [];
  let experienceCount = 0;

  for (const section of safe.sections) {
    const lines = section.content.items
      .map(formatSectionItemLine)
      .filter((line): line is string => Boolean(line));
    if (lines.length === 0) continue;
    sectionBlocks.push({ title: section.title, lines });
    if (/exp|work|career|role/i.test(section.title)) {
      experienceCount += section.content.items.filter((i) => i.type === "heading").length;
    }
  }

  return {
    fullName,
    headline,
    skills: collectSkillsFromSections(safe),
    publicLinks,
    sectionBlocks,
    experienceCount,
  };
}

export function buildDiscoveryDossierText(
  rawResume: Resume,
  meta: DiscoveryMeta,
): string {
  const summary = extractDiscoverySummary(rawResume, meta);
  const parts: string[] = [
    `Name: ${summary.fullName}`,
    summary.headline ? `Headline: ${summary.headline}` : "",
    meta.locationRegion ? `Region: ${redactInlinePii(meta.locationRegion)}` : "",
    `Availability: ${meta.availability}`,
    meta.workModes.length > 0 ? `Work modes: ${meta.workModes.join(", ")}` : "",
    meta.roleTags.length > 0 ? `Target roles: ${meta.roleTags.join(", ")}` : "",
    summary.skills.length > 0 ? `Skills: ${summary.skills.join(", ")}` : "",
  ].filter(Boolean);

  for (const block of summary.sectionBlocks) {
    parts.push(`\n[${block.title}]\n${block.lines.join("\n")}`);
  }

  const cleanVault = redactInlinePii(meta.contextVault).trim();
  if (cleanVault.length > 0) {
    parts.push(`\n[Candidate Additional Context]\n${cleanVault}`);
  }

  return parts.join("\n");
}

export function renderProfileLlmsTxt(params: {
  slug: string;
  baseUrl: string;
  resume: Resume;
  meta: DiscoveryMeta;
}): string {
  const { slug, baseUrl, resume, meta } = params;
  const summary = extractDiscoverySummary(resume, meta);
  const canonicalUrl = `${baseUrl.replace(/\/+$/, "")}/p/${slug}`;
  const header = summary.headline
    ? `# ${summary.fullName} - ${summary.headline}`
    : `# ${summary.fullName}`;

  const lines: string[] = [header, ""];
  lines.push(`- Canonical Profile: ${canonicalUrl}`);
  lines.push(`- Availability: ${meta.availability}`);
  if (meta.workModes.length > 0) lines.push(`- Work Modes: ${meta.workModes.join(", ")}`);
  if (meta.locationRegion) lines.push(`- Region: ${redactInlinePii(meta.locationRegion)}`);
  if (meta.roleTags.length > 0) lines.push(`- Target Roles: ${meta.roleTags.join(", ")}`);
  if (summary.skills.length > 0) {
    lines.push("", "## Skills", "", summary.skills.join(", "));
  }
  for (const block of summary.sectionBlocks) {
    lines.push("", `## ${block.title}`, "", ...block.lines);
  }
  if (summary.publicLinks.length > 0) {
    lines.push("", "## Public Links", "");
    for (const link of summary.publicLinks) {
      lines.push(`- ${link.label}: ${link.url}`);
    }
  }
  lines.push(
    "",
    "## Contact & Privacy Notice",
    "",
    `Direct PII (personal email, phone, and street address) is omitted from machine-readable outputs. Review or inquire via ${canonicalUrl}.`,
  );

  return lines.join("\n").trimEnd() + "\n";
}

export function renderProfileJsonLd(params: {
  slug: string;
  baseUrl: string;
  resume: Resume;
  meta: DiscoveryMeta;
}): Record<string, unknown> {
  const { slug, baseUrl, resume, meta } = params;
  const summary = extractDiscoverySummary(resume, meta);
  const canonicalUrl = `${baseUrl.replace(/\/+$/, "")}/p/${slug}`;
  const cleanRegion = redactInlinePii(meta.locationRegion).trim();

  const person: Record<string, unknown> = {
    "@type": "Person",
    name: summary.fullName,
    url: canonicalUrl,
    ...(summary.headline ? { jobTitle: summary.headline } : {}),
    ...(summary.skills.length > 0 ? { knowsAbout: summary.skills } : {}),
    ...(cleanRegion ? { homeLocation: { "@type": "Place", name: cleanRegion } } : {}),
    ...(summary.publicLinks.length > 0 ? { sameAs: summary.publicLinks.map((l) => l.url) } : {}),
  };

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: canonicalUrl,
    dateModified: resume.updatedAt,
    mainEntity: person,
  };
}
