import type {
  Item,
  PersonalInfo,
  Resume,
  Section,
  SectionLayout,
  SharePrivacySettings,
} from "@/types/resume";
import { createDefaultMetadata } from "./defaults";

interface RawResumePayload {
  metadata?: Partial<Resume["metadata"]>;
  personal?: Partial<PersonalInfo>;
  sections?: Section[];
}

interface MaskFlags {
  hideEmail: boolean;
  hidePhone: boolean;
  hideLocation: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isSectionLayout(value: unknown): value is SectionLayout {
  return value === "list" || value === "grid" || value === "inline";
}

function isMaskedContactType(type: string, flags: MaskFlags): boolean {
  if (type === "email" && flags.hideEmail) return true;
  if (type === "phone" && flags.hidePhone) return true;
  if (type === "location" && flags.hideLocation) return true;
  return false;
}

function filterVisibleItems(items: unknown, flags: MaskFlags): Item[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is Item =>
      isRecord(item) &&
      typeof item.id === "string" &&
      typeof item.type === "string" &&
      item.visible !== false &&
      !isMaskedContactType(item.type, flags),
  );
}

function sanitizeSection(section: unknown, flags: MaskFlags): Section | null {
  if (!isRecord(section) || section.visible === false) return null;
  if (typeof section.id !== "string" || typeof section.title !== "string") return null;
  if (!isRecord(section.content) || !isSectionLayout(section.content.layout)) return null;

  const id = typeof section.content.id === "string" ? section.content.id : section.id;
  const items = filterVisibleItems(section.content.items, flags);
  const content =
    typeof section.content.columns === "number"
      ? { id, layout: section.content.layout, columns: section.content.columns, items }
      : { id, layout: section.content.layout, items };

  return { id: section.id, title: section.title, visible: true, content };
}

function filterVisibleSections(sections: unknown, flags: MaskFlags): Section[] {
  if (!Array.isArray(sections)) return [];
  const result: Section[] = [];
  for (const rawSection of sections) {
    const clean = sanitizeSection(rawSection, flags);
    if (clean) result.push(clean);
  }
  return result;
}

function sanitizePersonalInfo(raw: Partial<PersonalInfo> | undefined, flags: MaskFlags): PersonalInfo {
  const fullName = typeof raw?.fullName === "string" ? raw.fullName : "";
  const details = filterVisibleItems(raw?.details, flags);
  return {
    fullName,
    ...(typeof raw?.jobTitle === "string" ? { jobTitle: raw.jobTitle } : {}),
    ...(typeof raw?.avatar === "string" ? { avatar: raw.avatar } : {}),
    details,
  };
}

function extractMaskFlags(privacy: SharePrivacySettings | undefined): MaskFlags {
  return {
    hideEmail: Boolean(privacy?.hideEmail),
    hidePhone: Boolean(privacy?.hidePhone),
    hideLocation: Boolean(privacy?.hideLocation),
  };
}

function buildSanitizedMetadata(rawMeta: Partial<Resume["metadata"]> | undefined): Resume["metadata"] {
  const defaults = createDefaultMetadata(rawMeta?.template);
  const rest = { ...rawMeta };
  delete rest.sharePrivacy;
  return {
    ...defaults,
    ...rest,
    template: rawMeta?.template ?? defaults.template,
    typography: rawMeta?.typography ?? defaults.typography,
    colors: rawMeta?.colors ?? defaults.colors,
  };
}

export function sanitizePublicResumeData(raw: Record<string, unknown>): {
  metadata: Resume["metadata"];
  personal: PersonalInfo;
  sections: Section[];
} {
  const payload = raw as RawResumePayload;
  const flags = extractMaskFlags(payload.metadata?.sharePrivacy);

  return {
    metadata: buildSanitizedMetadata(payload.metadata),
    personal: sanitizePersonalInfo(payload.personal, flags),
    sections: filterVisibleSections(payload.sections, flags),
  };
}

const INLINE_EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const INLINE_PHONE_RE =
  /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3}[\s.-])\d{3,4}[\s.-]?\d{4}\b/g;

export function redactInlinePii(text: string): string {
  return text
    .replace(INLINE_EMAIL_RE, "[redacted]")
    .replace(INLINE_PHONE_RE, "[redacted]");
}

function isSafeDiscoveryLinkUrl(url: string): boolean {
  const normalized = url.trim().toLowerCase();
  if (normalized.startsWith("mailto:") || normalized.startsWith("tel:")) return false;
  return normalized.startsWith("https://") || normalized.startsWith("http://");
}

function sanitizeDiscoveryLinkItem(
  item: Extract<Section["content"]["items"][number], { type: "link" }>,
): Section["content"]["items"][number] | null {
  if (!isSafeDiscoveryLinkUrl(item.value.url) || INLINE_EMAIL_RE.test(item.value.url)) {
    return null;
  }
  return {
    ...item,
    value: {
      label: redactInlinePii(item.value.label),
      url: item.value.url.trim(),
    },
  };
}

function sanitizeDiscoverySectionItem(
  item: Section["content"]["items"][number],
): Section["content"]["items"][number] | null {
  if (!item.visible) return null;
  if (item.type === "email" || item.type === "phone" || item.type === "location") return null;
  if (item.type === "link") return sanitizeDiscoveryLinkItem(item);
  if (item.type === "description" || item.type === "heading" || item.type === "sub-heading") {
    return { ...item, value: redactInlinePii(item.value) };
  }
  return item;
}

function buildDiscoveryMetadata(meta: Resume["metadata"]): Resume["metadata"] {
  return {
    template: meta.template,
    showFooter: meta.showFooter,
    showTopNote: meta.showTopNote,
    typography: meta.typography,
    colors: meta.colors,
    ...(meta.templateConfig ? { templateConfig: meta.templateConfig } : {}),
  };
}

export function sanitizeForPublicDiscovery(resume: Resume): Resume {
  const sections: Section[] = resume.sections
    .filter((section) => section.visible)
    .map((section) => ({
      ...section,
      title: redactInlinePii(section.title),
      content: {
        ...section.content,
        items: section.content.items
          .map(sanitizeDiscoverySectionItem)
          .filter((item): item is NonNullable<typeof item> => item !== null),
      },
    }))
    .filter((section) => section.content.items.length > 0);

  const safeDetails = Array.isArray(resume.personal.details)
    ? resume.personal.details
        .map(sanitizeDiscoverySectionItem)
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];

  return {
    id: resume.id,
    userId: "",
    title: redactInlinePii(resume.title),
    isPublic: true,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
    metadata: buildDiscoveryMetadata(resume.metadata),
    personal: {
      fullName: redactInlinePii(resume.personal.fullName),
      ...(resume.personal.jobTitle ? { jobTitle: redactInlinePii(resume.personal.jobTitle) } : {}),
      details: safeDetails,
    },
    sections,
  };
}
