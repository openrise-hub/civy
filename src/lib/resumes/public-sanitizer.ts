import type { Item, PersonalInfo, Resume, Section, SectionLayout } from "@/types/resume";
import { createDefaultMetadata } from "./defaults";

interface RawResumePayload {
  metadata?: Partial<Resume["metadata"]>;
  personal?: Partial<PersonalInfo>;
  sections?: Section[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSectionLayout(value: unknown): value is SectionLayout {
  return value === "list" || value === "grid" || value === "inline";
}

function filterVisibleItems(items: unknown): Item[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is Item =>
      isRecord(item) &&
      typeof item.id === "string" &&
      typeof item.type === "string" &&
      item.visible !== false,
  );
}

function sanitizeSection(section: unknown): Section | null {
  if (!isRecord(section) || section.visible === false) return null;
  if (typeof section.id !== "string" || typeof section.title !== "string") return null;
  if (!isRecord(section.content) || !isSectionLayout(section.content.layout)) return null;

  const id = typeof section.content.id === "string" ? section.content.id : section.id;
  const items = filterVisibleItems(section.content.items);
  const content =
    typeof section.content.columns === "number"
      ? { id, layout: section.content.layout, columns: section.content.columns, items }
      : { id, layout: section.content.layout, items };

  return { id: section.id, title: section.title, visible: true, content };
}

function filterVisibleSections(sections: unknown): Section[] {
  if (!Array.isArray(sections)) return [];
  const result: Section[] = [];
  for (const rawSection of sections) {
    const clean = sanitizeSection(rawSection);
    if (clean) result.push(clean);
  }
  return result;
}

function sanitizePersonalInfo(raw: Partial<PersonalInfo> | undefined): PersonalInfo {
  const fullName = typeof raw?.fullName === "string" ? raw.fullName : "";
  const details = filterVisibleItems(raw?.details);
  return {
    fullName,
    ...(typeof raw?.jobTitle === "string" ? { jobTitle: raw.jobTitle } : {}),
    ...(typeof raw?.avatar === "string" ? { avatar: raw.avatar } : {}),
    details,
  };
}

export function sanitizePublicResumeData(raw: Record<string, unknown>): {
  metadata: Resume["metadata"];
  personal: PersonalInfo;
  sections: Section[];
} {
  const payload = raw as RawResumePayload;
  const defaults = createDefaultMetadata(payload.metadata?.template ?? "modern");

  const metadata: Resume["metadata"] = {
    ...defaults,
    ...(payload.metadata ?? {}),
    template: payload.metadata?.template ?? defaults.template,
    typography: payload.metadata?.typography ?? defaults.typography,
    colors: payload.metadata?.colors ?? defaults.colors,
  };

  return {
    metadata,
    personal: sanitizePersonalInfo(payload.personal),
    sections: filterVisibleSections(payload.sections),
  };
}
