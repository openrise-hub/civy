import { RESUME_LIMITS } from "@/constants/limits";
import { createResumeId } from "@/lib/resumes/defaults";
import type { Item, Section, SectionLayout } from "@/types/resume";
import {
  computeItemsFingerprint,
  extractEntryPreview,
  isNonEmptyItem,
} from "./cross-cv-entries";

export { computeItemsFingerprint, extractEntryPreview };

export type LibraryCategory = "experience" | "education" | "skills" | "summary" | "other";

export interface LibrarySourceRef {
  resumeId: string;
  resumeTitle: string;
  sectionTitle: string;
}

export interface LibraryEntry {
  id: string;
  fingerprint: string;
  category: LibraryCategory;
  sectionTitle: string;
  sectionLayout: SectionLayout;
  sectionColumns?: number;
  title: string;
  subtitle: string;
  dateLabel: string;
  preview: string;
  items: Item[];
  sources: LibrarySourceRef[];
  isWholeSection: boolean;
}

export interface CrossCvLibrary {
  entries: LibraryEntry[];
  sourceResumes: { id: string; title: string; updatedAt: string }[];
}

export interface LibrarySourceResume {
  id: string;
  title: string;
  updatedAt: string;
  sections: Section[];
}

const CATEGORY_KEYWORDS: { category: Exclude<LibraryCategory, "other">; tokens: string[] }[] = [
  {
    category: "experience",
    tokens: ["exper", "work", "employ", "career", "historial", "emploi", "опыт", "经历", "अनुभव", "خبرة", "অভিজ্ঞতা"],
  },
  {
    category: "education",
    tokens: ["educat", "academic", "school", "degree", "educac", "formac", "etud", "образов", "教育", "शिक्षा", "تعليم", "শিক্ষা"],
  },
  {
    category: "skills",
    tokens: ["skill", "tech", "stack", "competenc", "habilidad", "навык", "技能", "कौशल", "مهار", "দক্ষতা"],
  },
  {
    category: "summary",
    tokens: ["summar", "profile", "about", "bio", "objectiv", "resumen", "perfil", "резюме", "简介", "सारांश", "نبذة", "সারসংক্ষেপ"],
  },
];

function normTitle(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function classifySectionCategory(title: string, items: Item[]): LibraryCategory {
  const lower = title.trim().toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.tokens.some((token) => lower.includes(token))) {
      return entry.category;
    }
  }
  if (items.some((item) => item.type === "tags" || item.type === "rating")) {
    return "skills";
  }
  return "other";
}

function splitByHeadings(rawItems: Item[]): { items: Item[]; isWholeSection: boolean }[] {
  const blocks: { items: Item[]; isWholeSection: boolean }[] = [];
  let current: Item[] = [];

  for (const item of rawItems) {
    if (item.type === "separator") {
      if (current.length > 0) blocks.push({ items: current, isWholeSection: false });
      current = [];
      continue;
    }
    if (!isNonEmptyItem(item)) continue;
    if (item.type === "heading" && current.length > 0) {
      blocks.push({ items: current, isWholeSection: false });
      current = [item];
      continue;
    }
    current.push(item);
  }
  if (current.length > 0) blocks.push({ items: current, isWholeSection: false });
  return blocks;
}

export function splitSectionIntoEntryBlocks(
  section: Section,
): { items: Item[]; isWholeSection: boolean }[] {
  const rawItems = section.content.items;
  const hasHeading = rawItems.some((item) => item.type === "heading" && isNonEmptyItem(item));
  if (hasHeading) return splitByHeadings(rawItems);

  const nonEmpty = rawItems.filter(isNonEmptyItem);
  if (nonEmpty.length === 0) return [];

  const category = classifySectionCategory(section.title, nonEmpty);
  const allDescriptions = nonEmpty.every((item) => item.type === "description");
  if ((category === "experience" || category === "education") && allDescriptions && nonEmpty.length > 1) {
    return nonEmpty.map((item) => ({ items: [item], isWholeSection: false }));
  }

  const allTags = nonEmpty.every((item) => item.type === "tags");
  if (allTags && nonEmpty.length > 1) {
    return nonEmpty.map((item) => ({ items: [item], isWholeSection: false }));
  }

  return [{ items: nonEmpty, isWholeSection: true }];
}

function addBlockEntry(
  byKey: Map<string, LibraryEntry>,
  resume: LibrarySourceResume,
  section: Section,
  category: LibraryCategory,
  block: { items: Item[]; isWholeSection: boolean },
): void {
  const fingerprint = `${category}::${computeItemsFingerprint(block.items)}`;
  const sourceRef: LibrarySourceRef = {
    resumeId: resume.id,
    resumeTitle: resume.title,
    sectionTitle: section.title,
  };
  const existing = byKey.get(fingerprint);
  if (existing) {
    if (!existing.sources.some((src) => src.resumeId === resume.id)) {
      existing.sources.push(sourceRef);
    }
    return;
  }

  const preview = extractEntryPreview(block.items, section.title || category);
  byKey.set(fingerprint, {
    id: `${resume.id}:${section.id}:${String(byKey.size)}`,
    fingerprint,
    category,
    sectionTitle: section.title,
    sectionLayout: section.content.layout,
    ...(section.content.columns !== undefined ? { sectionColumns: section.content.columns } : {}),
    ...preview,
    items: block.items,
    sources: [sourceRef],
    isWholeSection: block.isWholeSection,
  });
}

export function buildCrossCvLibrary(resumes: LibrarySourceResume[]): CrossCvLibrary {
  const byKey = new Map<string, LibraryEntry>();
  const sourceResumes: { id: string; title: string; updatedAt: string }[] = [];

  for (const resume of resumes) {
    sourceResumes.push({ id: resume.id, title: resume.title, updatedAt: resume.updatedAt });
    for (const section of resume.sections) {
      const category = classifySectionCategory(section.title, section.content.items);
      for (const block of splitSectionIntoEntryBlocks(section)) {
        addBlockEntry(byKey, resume, section, category, block);
      }
    }
  }

  return { entries: [...byKey.values()], sourceResumes };
}

export function collectCurrentResumeFingerprints(sections: Section[]): Set<string> {
  const set = new Set<string>();
  for (const section of sections) {
    const category = classifySectionCategory(section.title, section.content.items);
    for (const block of splitSectionIntoEntryBlocks(section)) {
      set.add(`${category}::${computeItemsFingerprint(block.items)}`);
    }
  }
  return set;
}

export function cloneItemsWithFreshIds(items: Item[]): Item[] {
  return items.map((item) => ({ ...structuredClone(item), id: createResumeId() }));
}

function findMatchingSectionIndex(sections: Section[], selection: LibraryEntry): number {
  const targetTitle = normTitle(selection.sectionTitle);
  const byTitle = sections.findIndex((sec) => targetTitle.length > 0 && normTitle(sec.title) === targetTitle);
  if (byTitle !== -1) return byTitle;

  if (selection.category === "other" || selection.isWholeSection) return -1;
  return sections.findIndex(
    (sec) => classifySectionCategory(sec.title, sec.content.items) === selection.category,
  );
}

function appendSelectionItems(section: Section, selection: LibraryEntry): Section | null {
  const capacity = RESUME_LIMITS.MAX_ITEMS_PER_SECTION - section.content.items.length;
  if (selection.items.length > capacity || selection.items.length === 0) return null;
  const cloned = cloneItemsWithFreshIds(selection.items);
  return {
    ...section,
    content: {
      ...section.content,
      items: [...section.content.items, ...cloned],
    },
  };
}

function insertIntoTargetSection(
  currentSections: Section[],
  targetSectionId: string,
  selections: LibraryEntry[],
): { sections: Section[]; insertedCount: number; focusSectionId: string | null } {
  const nextSections = [...currentSections];
  const idx = nextSections.findIndex((sec) => sec.id === targetSectionId);
  if (idx === -1) return { sections: currentSections, insertedCount: 0, focusSectionId: null };

  let target = nextSections[idx];
  let insertedCount = 0;
  for (const sel of selections) {
    if (!target) break;
    const updated = appendSelectionItems(target, sel);
    if (!updated) continue;
    target = updated;
    insertedCount += 1;
  }
  if (!target || insertedCount === 0) {
    return { sections: currentSections, insertedCount: 0, focusSectionId: null };
  }
  nextSections[idx] = target;
  return { sections: nextSections, insertedCount, focusSectionId: target.id };
}

function createSectionFromSelection(sel: LibraryEntry): Section {
  return {
    id: createResumeId(),
    title: sel.sectionTitle || sel.title,
    visible: true,
    content: {
      id: createResumeId(),
      layout: sel.sectionLayout,
      ...(sel.sectionColumns !== undefined ? { columns: sel.sectionColumns } : {}),
      items: cloneItemsWithFreshIds(sel.items.slice(0, RESUME_LIMITS.MAX_ITEMS_PER_SECTION)),
    },
  };
}

export function applyLibrarySelectionsToSections(
  currentSections: Section[],
  selections: LibraryEntry[],
  targetSectionId?: string | null,
): { sections: Section[]; insertedCount: number; focusSectionId: string | null } {
  if (targetSectionId) {
    return insertIntoTargetSection(currentSections, targetSectionId, selections);
  }

  const nextSections = [...currentSections];
  let insertedCount = 0;
  let focusSectionId: string | null = null;

  for (const sel of selections) {
    if (sel.items.length === 0) continue;
    const matchIdx = findMatchingSectionIndex(nextSections, sel);
    const matched = matchIdx !== -1 ? nextSections[matchIdx] : undefined;
    const appended = matched ? appendSelectionItems(matched, sel) : null;
    if (appended) {
      nextSections[matchIdx] = appended;
      insertedCount += 1;
      focusSectionId = appended.id;
      continue;
    }

    if (nextSections.length >= RESUME_LIMITS.MAX_SECTIONS) continue;
    const newSection = createSectionFromSelection(sel);
    nextSections.push(newSection);
    insertedCount += 1;
    focusSectionId = newSection.id;
  }

  return {
    sections: insertedCount > 0 ? nextSections : currentSections,
    insertedCount,
    focusSectionId,
  };
}
