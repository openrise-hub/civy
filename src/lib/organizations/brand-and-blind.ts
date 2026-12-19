import { ALL_TEMPLATES } from "@/constants/limits";
import type { Item, Resume, Section } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import type { BlindModeOptions, OrgBrandKit } from "./org-schema";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_RE =
  /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{3}[\s.-])\d{3,4}[\s.-]?\d{4}\b/g;
const SOCIAL_URL_RE =
  /https?:\/\/(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|x\.com|twitter\.com)\/\S+/gi;
const SOCIAL_HANDLE_RE = /(?:^|(?<=\s))@[a-zA-Z0-9_.-]{3,40}\b/g;

const SOCIAL_HOSTS = [
  "linkedin.com",
  "github.com",
  "gitlab.com",
  "x.com",
  "twitter.com",
];

const EXPERIENCE_SECTION_RE = /exp|work|career|role|empl|laboral|puesto/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function formatBlindCandidateName(
  fullName: string,
  options: BlindModeOptions,
): string {
  const alias = options.candidateAlias.trim();
  if (alias.length > 0) return alias;
  const trimmed = fullName.trim();
  if (!trimmed) return "Candidate";
  if (!options.maskLastName) return trimmed;
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Candidate";
  const last = parts.at(-1) ?? "";
  return `${parts[0] ?? ""} ${last.charAt(0).toUpperCase()}.`;
}

export function redactBlindInlineText(
  text: string,
  options: BlindModeOptions,
): string {
  let out = text;
  if (options.maskContactInfo) {
    out = out.replace(EMAIL_RE, "[redacted]").replace(PHONE_RE, "[redacted]");
  }
  if (options.maskSocialHandles) {
    out = out.replace(SOCIAL_URL_RE, "[profile-redacted]").replace(SOCIAL_HANDLE_RE, "[handle]");
  }
  return out;
}

function isSocialOrContactUrl(url: string, options: BlindModeOptions): boolean {
  const lower = url.trim().toLowerCase();
  if (options.maskContactInfo && (lower.startsWith("mailto:") || lower.startsWith("tel:"))) {
    return true;
  }
  if (!options.maskSocialHandles) return false;
  return SOCIAL_HOSTS.some((host) => lower.includes(host));
}

function anonymizeLinkItem(
  item: Extract<Item, { type: "link" }>,
  options: BlindModeOptions,
): Item | null {
  if (isSocialOrContactUrl(item.value.url, options)) return null;
  if (options.maskContactInfo && EMAIL_RE.test(item.value.url)) return null;
  return {
    ...item,
    value: {
      label: redactBlindInlineText(item.value.label, options),
      url: item.value.url,
    },
  };
}

const CONTACT_DETAIL_TYPES = new Set(["email", "phone", "location"]);

function anonymizeSingleItem(
  item: Item,
  options: BlindModeOptions,
): Item | null {
  if (options.stripPhoto && item.type === "image") return null;
  if (options.maskContactInfo && CONTACT_DETAIL_TYPES.has(item.type)) return null;
  if (item.type === "link") return anonymizeLinkItem(item, options);
  if (item.type === "description" || item.type === "heading" || item.type === "sub-heading") {
    return { ...item, value: redactBlindInlineText(item.value, options) };
  }
  return item;
}

function replaceEmployerNames(
  items: Item[],
  placeholderBase: string,
): Item[] {
  const replacements = new Map<string, string>();
  let counter = 0;

  const firstPass = items.map((item) => {
    if (item.type !== "sub-heading") return item;
    const raw = item.value.trim();
    if (!raw) return item;
    const key = raw.toLowerCase();
    let masked = replacements.get(key);
    if (!masked) {
      counter += 1;
      masked = `${placeholderBase} #${String(counter)}`;
      replacements.set(key, masked);
    }
    return { ...item, value: masked };
  });

  if (replacements.size === 0) return firstPass;

  const entries = Array.from(replacements.entries()).sort((a, b) => b[0].length - a[0].length);
  return firstPass.map((item) => {
    if (item.type !== "description") return item;
    let nextValue = item.value;
    for (const [needle, masked] of entries) {
      if (needle.length < 3) continue;
      nextValue = nextValue.replace(new RegExp(`\\b${escapeRegExp(needle)}\\b`, "gi"), masked);
    }
    return { ...item, value: nextValue };
  });
}

function anonymizeSection(section: Section, options: BlindModeOptions): Section {
  const cleanedItems = section.content.items
    .map((item) => anonymizeSingleItem(item, options))
    .filter((item): item is Item => item !== null);

  const placeholder = options.employerPlaceholder.trim() || "Confidential Organization";
  const shouldMaskEmployers = options.maskEmployers && EXPERIENCE_SECTION_RE.test(section.title);
  const finalItems = shouldMaskEmployers
    ? replaceEmployerNames(cleanedItems, placeholder)
    : cleanedItems;

  return {
    ...section,
    title: redactBlindInlineText(section.title, options),
    content: { ...section.content, items: finalItems },
  };
}

export function anonymizeResumeForBlindMode(
  resume: Resume,
  options: BlindModeOptions,
): Resume {
  if (!options.enabled) return resume;

  const safeDetails = resume.personal.details
    .map((item) => anonymizeSingleItem(item, options))
    .filter((item): item is Item => item !== null);

  const safeJobTitle = resume.personal.jobTitle
    ? redactBlindInlineText(resume.personal.jobTitle, options)
    : undefined;

  return {
    ...resume,
    personal: {
      fullName: formatBlindCandidateName(resume.personal.fullName, options),
      ...(safeJobTitle ? { jobTitle: safeJobTitle } : {}),
      ...(!options.stripPhoto && resume.personal.avatar ? { avatar: resume.personal.avatar } : {}),
      details: safeDetails,
    },
    sections: resume.sections.map((section) => anonymizeSection(section, options)),
  };
}

function resolveBrandColors(
  existingColors: Partial<TemplateConfig["colors"]> | undefined,
  accentColor: string,
): Partial<TemplateConfig["colors"]> {
  if (!accentColor) return { ...(existingColors ?? {}) };
  return {
    ...(existingColors ?? {}),
    sectionTitles: accentColor,
    headline: accentColor,
    links: accentColor,
  };
}

function resolveBrandTemplates(
  existingTemplates: Partial<TemplateConfig["templates"]> | undefined,
  headerNote: string,
  footerText: string,
): Partial<TemplateConfig["templates"]> {
  const next: Partial<TemplateConfig["templates"]> = { ...(existingTemplates ?? {}) };
  if (headerNote) next.topNote = headerNote;
  if (footerText) next.footer = footerText;
  return next;
}

function resolveShowFooter(
  hasFooterText: boolean,
  hideCivyBranding: boolean,
  currentShowFooter: boolean,
): boolean {
  if (hasFooterText) return true;
  if (hideCivyBranding) return false;
  return currentShowFooter;
}

export function applyOrgBrandKitToResume(
  resume: Resume,
  brandKit: OrgBrandKit,
  baseConfig?: Partial<TemplateConfig>,
): {
  resume: Resume;
  templateConfig: Partial<TemplateConfig>;
  hideCivyFooter: boolean;
} {
  const existingCfg = baseConfig ?? resume.metadata.templateConfig ?? {};
  const nextColors = resolveBrandColors(existingCfg.colors, brandKit.accentColor);
  const headerNote = brandKit.headerNote.trim();
  const footerText = brandKit.footerText.trim();
  const hasHeaderNote = headerNote.length > 0;
  const hasFooterText = footerText.length > 0;
  const nextTemplates = resolveBrandTemplates(existingCfg.templates, headerNote, footerText);

  const templateConfig: Partial<TemplateConfig> = { ...existingCfg };
  if (Object.keys(nextColors).length > 0) {
    templateConfig.colors = nextColors as TemplateConfig["colors"];
  }
  if (Object.keys(nextTemplates).length > 0) {
    templateConfig.templates = nextTemplates as TemplateConfig["templates"];
  }
  if (brandKit.accentColor && existingCfg.layout) {
    templateConfig.layout = { ...existingCfg.layout, accentBarColor: brandKit.accentColor };
  }

  const templateValid =
    brandKit.defaultTemplate.length > 0 &&
    (ALL_TEMPLATES as readonly string[]).includes(brandKit.defaultTemplate);

  const nextResume: Resume = {
    ...resume,
    metadata: {
      ...resume.metadata,
      template: templateValid ? brandKit.defaultTemplate : resume.metadata.template,
      showTopNote: hasHeaderNote ? true : resume.metadata.showTopNote,
      showFooter: resolveShowFooter(hasFooterText, brandKit.hideCivyBranding, resume.metadata.showFooter),
      templateConfig,
    },
  };

  return {
    resume: nextResume,
    templateConfig,
    hideCivyFooter: brandKit.hideCivyBranding,
  };
}

export function applyOrgPresentation(
  resume: Resume,
  brandKit: OrgBrandKit,
  blindOptions: BlindModeOptions,
): {
  resume: Resume;
  templateConfig: Partial<TemplateConfig>;
  hideCivyFooter: boolean;
} {
  const blinded = anonymizeResumeForBlindMode(resume, blindOptions);
  return applyOrgBrandKitToResume(blinded, brandKit);
}
