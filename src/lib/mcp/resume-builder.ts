import type { Item, PersonalInfo, Resume, Section } from "@/types/resume";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import { parseImportedResumeFile } from "@/lib/resumes/import-export";
import {
  makeDateRangeItem,
  makeLinkItem,
  makeSection,
  makeStringItem,
  makeTagsItem,
} from "@/lib/resumes/import-text";
import { resumeDataSchema } from "@/lib/resumes/resume-schema";
import { formatResumeValidationError } from "@/lib/resumes/queries";
import { applyStyleToMetadata } from "./style-overrides";
import type {
  McpCreateResumeInput,
  McpCustomSectionInput,
  McpEducationInput,
  McpEntryInput,
  McpPersonalInput,
  McpSkillGroupInput,
  McpStyleInput,
  McpUpdateResumeInput,
} from "./schemas";

interface ValidatedResumePayload {
  title: string;
  data: ReturnType<typeof resumeDataSchema.parse>;
}

export type BuildResumePayloadResult =
  | { ok: true; payload: ValidatedResumePayload }
  | { ok: false; error: string };

function pushIfPresent(items: Item[], type: "sub-heading" | "location" | "email" | "phone", value?: string): void {
  const trimmed = value?.trim();
  if (trimmed) items.push(makeStringItem(type, trimmed));
}

function buildPersonalInfo(input: McpPersonalInput): PersonalInfo {
  const details: Item[] = [];
  pushIfPresent(details, "email", input.email);
  pushIfPresent(details, "phone", input.phone);
  pushIfPresent(details, "location", input.location);
  for (const link of input.links ?? []) {
    details.push(makeLinkItem(link.label, link.url));
  }

  const jobTitle = input.jobTitle?.trim();
  return {
    fullName: input.fullName.trim(),
    ...(jobTitle ? { jobTitle } : {}),
    details: details.slice(0, 10),
  };
}

function formatBulletLine(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("-") ? trimmed : `- ${trimmed}`;
}

function buildEntryDescription(summary?: string, highlights?: readonly string[]): string | null {
  const lines: string[] = [];
  const trimmedSummary = summary?.trim();
  if (trimmedSummary) lines.push(trimmedSummary);
  for (const bullet of highlights ?? []) {
    const line = formatBulletLine(bullet);
    if (line) lines.push(line);
  }
  return lines.length > 0 ? lines.join("\n") : null;
}

function buildEntryItems(entry: McpEntryInput): Item[] {
  const items: Item[] = [makeStringItem("heading", entry.role)];
  pushIfPresent(items, "sub-heading", entry.company);
  pushIfPresent(items, "location", entry.location);
  if (entry.startDate?.trim()) {
    items.push(makeDateRangeItem(entry.startDate, entry.endDate));
  }
  const description = buildEntryDescription(entry.summary, entry.highlights);
  if (description) items.push(makeStringItem("description", description));
  if (entry.link) items.push(makeLinkItem(entry.link.label, entry.link.url));
  return items;
}

function buildEducationSection(entries: readonly McpEducationInput[]): Section {
  const items: Item[] = [];
  for (const edu of entries) {
    items.push(makeStringItem("heading", edu.degree));
    if (edu.institution?.trim()) items.push(makeStringItem("sub-heading", edu.institution));
    if (edu.location?.trim()) items.push(makeStringItem("location", edu.location));
    if (edu.startDate?.trim()) {
      items.push(makeDateRangeItem(edu.startDate, edu.endDate));
    }
    if (edu.details && edu.details.length > 0) {
      const desc = edu.details.map((d) => (d.startsWith("-") ? d : `- ${d}`)).join("\n");
      items.push(makeStringItem("description", desc));
    }
  }
  return makeSection("Education", items);
}

function buildSkillsSection(groups: readonly McpSkillGroupInput[]): Section {
  const items = groups.map((group) => makeTagsItem(group.items, group.category));
  return makeSection("Skills", items);
}

function buildCustomSection(custom: McpCustomSectionInput): Section {
  const items: Item[] = [];
  if (custom.text?.trim()) items.push(makeStringItem("description", custom.text));
  for (const entry of custom.entries ?? []) {
    items.push(...buildEntryItems(entry));
  }
  if (custom.tags && custom.tags.length > 0) {
    items.push(makeTagsItem(custom.tags));
  }
  return {
    id: createResumeId(),
    title: custom.title.trim(),
    visible: true,
    content: {
      id: createResumeId(),
      layout: custom.layout ?? "list",
      items,
    },
  };
}

function hasEntries<T>(items: readonly T[] | undefined): items is readonly T[] {
  return items !== undefined && items.length > 0;
}

function buildSemanticSections(input: {
  summary?: string | undefined;
  experience?: readonly McpEntryInput[] | undefined;
  education?: readonly McpEducationInput[] | undefined;
  skills?: readonly McpSkillGroupInput[] | undefined;
  projects?: readonly McpEntryInput[] | undefined;
  customSections?: readonly McpCustomSectionInput[] | undefined;
}): Section[] {
  const sections: Section[] = [];
  const summary = input.summary?.trim();
  if (summary) sections.push(makeSection("Summary", [makeStringItem("description", summary)]));
  if (hasEntries(input.experience)) sections.push(makeSection("Experience", input.experience.flatMap(buildEntryItems)));
  if (hasEntries(input.education)) sections.push(buildEducationSection(input.education));
  if (hasEntries(input.skills)) sections.push(buildSkillsSection(input.skills));
  if (hasEntries(input.projects)) sections.push(makeSection("Projects", input.projects.flatMap(buildEntryItems)));
  for (const custom of input.customSections ?? []) sections.push(buildCustomSection(custom));
  return sections;
}

function validateCandidate(
  title: string,
  candidate: Record<string, unknown>,
): BuildResumePayloadResult {
  const validated = resumeDataSchema.safeParse(candidate);
  if (!validated.success) {
    return {
      ok: false,
      error: formatResumeValidationError(validated.error.issues),
    };
  }
  return {
    ok: true,
    payload: {
      title: title.trim().slice(0, 100) || "Untitled Resume",
      data: validated.data,
    },
  };
}

function parseSourcePayload(
  sourceText: string,
  sourceFormat: "yaml" | "json" | undefined,
  fallbackTitle: string,
  style: McpStyleInput | undefined,
): BuildResumePayloadResult {
  const ext = sourceFormat ?? (sourceText.trim().startsWith("{") ? "json" : "yaml");
  const parsed = parseImportedResumeFile({ filename: `resume.${ext}`, text: sourceText });
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const metadata = applyStyleToMetadata(parsed.draft.data.metadata, style);
  return validateCandidate(fallbackTitle || parsed.draft.title, {
    ...parsed.draft.data,
    metadata,
  });
}

function buildFromSemanticInput(
  input: McpCreateResumeInput,
  personalInput: McpPersonalInput,
): BuildResumePayloadResult {
  const baseMetadata = createDefaultMetadata(input.style?.template ?? "modern");
  const metadata = applyStyleToMetadata(baseMetadata, input.style);
  const personal = buildPersonalInfo(personalInput);
  const sections = buildSemanticSections(input);
  const title = input.title?.trim() ?? `${personal.fullName} Resume`;
  return validateCandidate(title, { metadata, personal, sections });
}

export function buildCreateResumePayload(input: McpCreateResumeInput): BuildResumePayloadResult {
  if (input.sourceText) {
    const title = input.title?.trim() ?? input.personal?.fullName ?? "";
    return parseSourcePayload(input.sourceText, input.sourceFormat, title, input.style);
  }
  if (!input.personal) {
    return { ok: false, error: "Provide either personal details or sourceText to create a resume" };
  }
  return buildFromSemanticInput(input, input.personal);
}

function upsertSectionList(existing: Section[], title: string, next: Section): Section[] {
  const idx = existing.findIndex((s) => s.title.toLowerCase() === title.toLowerCase());
  if (idx === -1) return [...existing, next];
  return existing.map((section, index) => (index === idx ? next : section));
}

function mergeSemanticSections(existing: Section[], input: McpUpdateResumeInput): Section[] {
  let next = [...existing];
  if (input.summary !== undefined) {
    next = upsertSectionList(
      next,
      "Summary",
      makeSection("Summary", [makeStringItem("description", input.summary)]),
    );
  }
  if (input.experience !== undefined) {
    next = upsertSectionList(
      next,
      "Experience",
      makeSection("Experience", input.experience.flatMap(buildEntryItems)),
    );
  }
  if (input.education !== undefined) {
    next = upsertSectionList(next, "Education", buildEducationSection(input.education));
  }
  if (input.skills !== undefined) {
    next = upsertSectionList(next, "Skills", buildSkillsSection(input.skills));
  }
  if (input.projects !== undefined) {
    next = upsertSectionList(
      next,
      "Projects",
      makeSection("Projects", input.projects.flatMap(buildEntryItems)),
    );
  }
  for (const custom of input.customSections ?? []) {
    next = upsertSectionList(next, custom.title, buildCustomSection(custom));
  }
  return next;
}

function validateMergedUpdate(
  title: string,
  incoming: ReturnType<typeof resumeDataSchema.parse>,
  existingRawData: unknown,
): BuildResumePayloadResult {
  return validateCandidate(title, mergePreservedResumeFields(incoming, existingRawData));
}

export function buildUpdateResumePayload(
  existing: Resume,
  existingRawData: unknown,
  input: McpUpdateResumeInput,
): BuildResumePayloadResult {
  if (input.sourceText) {
    const parsed = parseSourcePayload(
      input.sourceText,
      input.sourceFormat,
      input.title ?? existing.title,
      input.style,
    );
    if (!parsed.ok) return parsed;
    return validateMergedUpdate(parsed.payload.title, parsed.payload.data, existingRawData);
  }

  const nextMetadata = applyStyleToMetadata(existing.metadata, input.style);
  const nextPersonal = input.personal ? buildPersonalInfo(input.personal) : existing.personal;
  const nextSections = mergeSemanticSections(existing.sections, input);
  const nextTitle = input.title?.trim() ?? existing.title;

  const validated = validateCandidate(nextTitle, {
    metadata: nextMetadata,
    personal: nextPersonal,
    sections: nextSections,
    ...(existing.coverLetter ? { coverLetter: existing.coverLetter } : {}),
  });
  if (!validated.ok) return validated;

  return validateMergedUpdate(validated.payload.title, validated.payload.data, existingRawData);
}

export function mergePreservedResumeFields(
  incoming: ReturnType<typeof resumeDataSchema.parse>,
  existingRaw: unknown,
): Record<string, unknown> {
  const existing = (existingRaw ?? {}) as {
    metadata?: { sharePrivacy?: unknown };
    reviewNotes?: unknown;
  };
  return {
    ...incoming,
    metadata: {
      ...incoming.metadata,
      ...(existing.metadata?.sharePrivacy !== undefined
        ? { sharePrivacy: existing.metadata.sharePrivacy }
        : {}),
    },
    ...(existing.reviewNotes !== undefined ? { reviewNotes: existing.reviewNotes } : {}),
  };
}

export function stripSensitiveResumeMetadata(resume: Resume): Resume {
  if (!resume.metadata.sharePrivacy) return resume;
  const { passcodeHash: _ph, reviewToken: _rt, ...safePrivacy } = resume.metadata.sharePrivacy;
  return {
    ...resume,
    metadata: {
      ...resume.metadata,
      sharePrivacy: safePrivacy,
    },
  };
}
