import { stringify as stringifyYaml } from "yaml";
import { parseImportedResumeFile } from "@/lib/resumes/import-export";
import { formatResumeValidationError } from "@/lib/resumes/queries";
import { resumeDataSchema } from "@/lib/resumes/resume-schema";
import { groupSectionItems, type GroupedEntryBlock } from "@/lib/templates/entry-layout";
import { detectDensityPreset } from "@/lib/templates/layout-presets";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import type { Item, Resume, Section } from "@/types/resume";
import type { BuildResumePayloadResult } from "./resume-builder";

function splitDescriptionLines(text: string): { summary?: string; highlights?: string[] } {
  const summaryLines: string[] = [];
  const highlights: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^[-*\u2022]\s+/.test(trimmed)) {
      highlights.push(trimmed.replace(/^[-*\u2022]\s+/, ""));
    } else {
      summaryLines.push(trimmed);
    }
  }

  return {
    ...(summaryLines.length > 0 ? { summary: summaryLines.join(" ") } : {}),
    ...(highlights.length > 0 ? { highlights } : {}),
  };
}

function appendEntryDateRange(record: Record<string, unknown>, dateItem: Item | undefined): void {
  if (dateItem?.type !== "date-range") return;
  if (dateItem.value.startDate) record.start_date = dateItem.value.startDate;
  if (dateItem.value.endDate) record.end_date = dateItem.value.endDate;
}

function appendEntryBodyChild(
  child: Item,
  summaryParts: string[],
  highlights: string[],
  record: Record<string, unknown>,
): void {
  if (child.type === "description") {
    const parsed = splitDescriptionLines(child.value);
    if (parsed.summary) summaryParts.push(parsed.summary);
    if (parsed.highlights) highlights.push(...parsed.highlights);
    return;
  }
  if (child.type === "link") record.url = child.value.url;
}

function serializeGroupedEntry(entry: GroupedEntryBlock): Record<string, unknown> {
  const record: Record<string, unknown> = { position: entry.heading.value };
  if (entry.subHeading?.value) record.company = entry.subHeading.value;
  if (entry.location?.value) record.location = entry.location.value;
  appendEntryDateRange(record, entry.dateRange);

  const summaryParts: string[] = [];
  const highlights: string[] = [];
  for (const child of entry.body) {
    appendEntryBodyChild(child, summaryParts, highlights, record);
  }

  if (summaryParts.length > 0) record.summary = summaryParts.join("\n");
  if (highlights.length > 0) record.highlights = highlights;
  return record;
}

function serializeLooseItem(item: Item): unknown {
  if (item.type === "tags") {
    return {
      label: item.value.name ?? "Skills",
      details: item.value.items.join(", "),
    };
  }
  if (item.type === "description") return item.value;
  if (item.type === "link") return { label: item.value.label, url: item.value.url };
  if (item.type === "heading") return { position: item.value };
  return null;
}

function serializeSectionBlocks(section: Section): unknown[] {
  const visibleItems = section.content.items.filter((item) => item.visible);
  const blocks = groupSectionItems(visibleItems);
  const entries: unknown[] = [];

  for (const block of blocks) {
    if (block.kind === "entry") {
      entries.push(serializeGroupedEntry(block));
    } else {
      const serialized = serializeLooseItem(block.item);
      if (serialized !== null) entries.push(serialized);
    }
  }
  return entries;
}

function setContactField(
  out: Record<string, unknown>,
  links: { label: string; url: string }[],
  item: Item,
): void {
  if (!item.visible) return;
  if (item.type === "link") {
    links.push({ label: item.value.label, url: item.value.url });
    return;
  }
  if ((item.type === "email" || item.type === "phone" || item.type === "location") && !out[item.type]) {
    out[item.type] = item.value;
  }
}

function collectContactFields(resume: Resume): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const links: { label: string; url: string }[] = [];
  for (const item of resume.personal.details) setContactField(out, links, item);
  if (links.length > 0) out.links = links;
  return out;
}

function serializeDesignBlock(resume: Resume): Record<string, unknown> {
  const resolved = resolveTemplateConfig(resume.metadata.template, resume.metadata.templateConfig);
  const colors: Record<string, string> = {
    accent: resolved.colors.sectionTitles,
    text: resolved.colors.body,
    page: resolved.layout?.pageBackground ?? "#FFFFFF",
  };
  if (resolved.layout?.sidebarBackground) {
    colors.sidebar = resolved.layout.sidebarBackground;
  }

  return {
    theme: resume.metadata.template,
    page_size: resolved.page.size,
    font_family: resolved.typography.fontFamily.body,
    font_size: resume.metadata.typography.fontSize,
    density: detectDensityPreset(resolved),
    colors,
  };
}

export function serializeResumeToDeclarativeYaml(resume: Resume): string {
  const sections: Record<string, unknown[]> = {};
  for (const section of resume.sections) {
    if (!section.visible) continue;
    const serialized = serializeSectionBlocks(section);
    if (serialized.length > 0) sections[section.title] = serialized;
  }

  const cv: Record<string, unknown> = {
    name: resume.personal.fullName,
    ...(resume.personal.jobTitle ? { headline: resume.personal.jobTitle } : {}),
    ...collectContactFields(resume),
    sections,
  };

  return stringifyYaml({
    cv,
    design: serializeDesignBlock(resume),
  });
}

export function parseYamlToResumePayload(
  yamlText: string,
  fallbackTitle?: string,
): BuildResumePayloadResult {
  const parsed = parseImportedResumeFile({ filename: "resume.yaml", text: yamlText });
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const validated = resumeDataSchema.safeParse(parsed.draft.data);
  if (!validated.success) {
    return {
      ok: false,
      error: formatResumeValidationError(validated.error.issues),
    };
  }

  const trimmedFallback = fallbackTitle?.trim();
  const chosenTitle =
    trimmedFallback && trimmedFallback.length > 0 ? trimmedFallback : parsed.draft.title;
  return {
    ok: true,
    payload: {
      title: chosenTitle.slice(0, 100) || "Untitled Resume",
      data: validated.data,
    },
  };
}
