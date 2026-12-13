import type { CoverLetterData, Item, PersonalInfo, Resume, Section } from "@/types/resume";
import { createDefaultMetadata, createResumeId } from "./defaults";

const LEGACY_ITEM_TYPE_MAP: Record<string, string> = {
  text: "description",
  bullet: "description",
  number: "description",
  date: "description",
  social: "link",
};

function migrateLegacyItem(item: Item): Item {
  if (item.type === "date-range") {
    const { startDate, endDate } = item.value;
    return {
      ...item,
      value: {
        startDate: startDate === "Present" ? "" : startDate,
        endDate: endDate === "Present" ? undefined : endDate,
      },
    };
  }
  const mappedType = LEGACY_ITEM_TYPE_MAP[item.type];
  if (mappedType) {
    return Object.assign({}, item, { type: mappedType });
  }
  return item;
}

function migrateSectionItems(rawItems: Item[]): Item[] {
  const mapped = rawItems.map(migrateLegacyItem);
  const results: Item[] = [];
  let pendingTags: string[] = [];

  const flushTags = (): void => {
    if (pendingTags.length === 0) return;
    results.push({
      id: createResumeId(),
      visible: true,
      type: "tags",
      value: { items: pendingTags, display: "pill" },
    });
    pendingTags = [];
  };

  for (const item of mapped) {
    if ((item as { type: string }).type === "tag") {
      if (typeof item.value === "string") pendingTags.push(item.value);
      continue;
    }
    flushTags();
    results.push(item);
  }
  flushTags();
  return results;
}

interface RawResumeBlob {
  metadata?: Partial<Resume["metadata"]>;
  personal?: PersonalInfo;
  sections?: Section[];
  coverLetter?: CoverLetterData;
}

function hydrateMetadata(rawMeta: Partial<Resume["metadata"]>): Resume["metadata"] {
  const defaults = createDefaultMetadata(rawMeta.template ?? "modern");
  return {
    template: rawMeta.template ?? defaults.template,
    ...(rawMeta.templateConfig !== undefined ? { templateConfig: rawMeta.templateConfig } : {}),
    showFooter: rawMeta.showFooter ?? defaults.showFooter,
    showTopNote: rawMeta.showTopNote ?? defaults.showTopNote,
    typography: rawMeta.typography ?? defaults.typography,
    colors: rawMeta.colors ?? defaults.colors,
    ...(rawMeta.sharePrivacy !== undefined ? { sharePrivacy: rawMeta.sharePrivacy } : {}),
  };
}

export function hydrateResumeFromRecord(input: {
  id: string;
  title: string;
  isPublic: boolean;
  data: Record<string, unknown>;
  migrateLegacy?: boolean;
}): Resume {
  const blob = input.data as RawResumeBlob;
  const sections = (blob.sections ?? []).map((section) =>
    input.migrateLegacy
      ? { ...section, content: { ...section.content, items: migrateSectionItems(section.content.items) } }
      : section,
  );

  return {
    id: input.id,
    userId: "",
    title: input.title,
    isPublic: input.isPublic,
    metadata: hydrateMetadata(blob.metadata ?? {}),
    personal: blob.personal ?? { fullName: "", details: [] },
    sections,
    ...(blob.coverLetter !== undefined ? { coverLetter: blob.coverLetter } : {}),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
