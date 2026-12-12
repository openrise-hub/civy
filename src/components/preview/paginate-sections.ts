import type { Section } from "@/types/resume";

export interface PaginationState {
  pages: Section[][];
  tallSectionIds: ReadonlySet<string>;
}

function appendTallSection(
  pages: Section[][],
  section: Section,
  hasMoreSections: boolean,
): number {
  const currentPage = pages[pages.length - 1];
  if (currentPage && currentPage.length > 0) {
    pages.push([section]);
  } else {
    currentPage?.push(section);
  }
  if (hasMoreSections) {
    pages.push([]);
  }
  return 0;
}

function appendNormalSection(
  pages: Section[][],
  section: Section,
  sectionHeight: number,
  currentHeight: number,
  contentHeight: number,
): number {
  const currentPage = pages[pages.length - 1];
  if (currentPage && currentPage.length > 0 && currentHeight + sectionHeight > contentHeight) {
    pages.push([section]);
    return sectionHeight;
  }
  currentPage?.push(section);
  return currentHeight + sectionHeight;
}

export function paginateSections(
  sections: Section[],
  heights: number[],
  headerHeight: number,
  contentHeight: number,
): PaginationState {
  if (sections.length === 0) {
    return { pages: [[]], tallSectionIds: new Set<string>() };
  }

  const pages: Section[][] = [[]];
  const tallSectionIds = new Set<string>();
  let currentHeight = headerHeight;

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (!section) continue;
    const sectionHeight = heights[i] ?? 0;

    if (sectionHeight > contentHeight) {
      tallSectionIds.add(section.id);
      currentHeight = appendTallSection(pages, section, i < sections.length - 1);
    } else {
      currentHeight = appendNormalSection(pages, section, sectionHeight, currentHeight, contentHeight);
    }
  }

  const nonEmpty = pages.filter((p) => p.length > 0);
  return { pages: nonEmpty.length > 0 ? nonEmpty : [[]], tallSectionIds };
}
