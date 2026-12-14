import type { Item, Section } from "@/types/resume";
import type { TemplateConfig, TemplateLayoutVariant } from "@/types/template";

export interface GroupedEntryBlock {
  kind: "entry";
  id: string;
  heading: Item;
  subHeading?: Item;
  dateRange?: Item;
  location?: Item;
  body: Item[];
}

export interface StandaloneItemBlock {
  kind: "standalone";
  id: string;
  item: Item;
}

export type SectionRenderBlock = GroupedEntryBlock | StandaloneItemBlock;

const SIDEBAR_TITLE_RE =
  /skill|tech|tool|language|certif|award|honor|interest|hobby|link|social|contact|competenc|stack|expertise|strength/i;

export function getLayoutVariant(config: TemplateConfig): TemplateLayoutVariant {
  return config.layout?.variant ?? "single-classic";
}

export function isSidebarLayout(variant: TemplateLayoutVariant): boolean {
  return variant === "sidebar-left" || variant === "sidebar-right";
}

export function isSidebarSection(section: Section): boolean {
  if (SIDEBAR_TITLE_RE.test(section.title)) return true;
  const visible = section.content.items.filter((i) => i.visible);
  if (visible.length === 0) return false;
  const tagOrRatingCount = visible.filter(
    (i) => i.type === "tags" || i.type === "rating" || i.type === "link",
  ).length;
  return tagOrRatingCount / visible.length >= 0.6;
}

export function partitionSidebarSections(sections: Section[]): {
  sidebar: Section[];
  main: Section[];
} {
  const sidebar: Section[] = [];
  const main: Section[] = [];

  for (const section of sections) {
    if (!section.visible) continue;
    if (isSidebarSection(section)) sidebar.push(section);
    else main.push(section);
  }

  if (sidebar.length === 0 && main.length > 2) {
    const fallback = main.pop();
    if (fallback) sidebar.push(fallback);
  }

  return { sidebar, main };
}

function attachToEntry(entry: GroupedEntryBlock, item: Item): boolean {
  if (item.type === "sub-heading" && !entry.subHeading && entry.body.length === 0) {
    entry.subHeading = item;
    return true;
  }
  if (item.type === "date-range" && !entry.dateRange && entry.body.length === 0) {
    entry.dateRange = item;
    return true;
  }
  if (item.type === "location" && !entry.location && entry.body.length === 0) {
    entry.location = item;
    return true;
  }
  entry.body.push(item);
  return true;
}

export function groupSectionItems(items: Item[]): SectionRenderBlock[] {
  const visible = items.filter((item) => item.visible);
  const blocks: SectionRenderBlock[] = [];
  let currentEntry: GroupedEntryBlock | null = null;

  for (const item of visible) {
    if (item.type === "heading") {
      currentEntry = { kind: "entry", id: item.id, heading: item, body: [] };
      blocks.push(currentEntry);
      continue;
    }
    if (item.type === "separator") {
      currentEntry = null;
      blocks.push({ kind: "standalone", id: item.id, item });
      continue;
    }
    if (currentEntry) {
      attachToEntry(currentEntry, item);
      continue;
    }
    blocks.push({ kind: "standalone", id: item.id, item });
  }

  return blocks;
}

export function getLayoutBadgeLabel(variant: TemplateLayoutVariant): string {
  switch (variant) {
    case "single-classic":
      return "Single Column";
    case "two-column-header":
      return "Split Header";
    case "banner-header":
      return "Full Banner";
    case "sidebar-left":
      return "Left Sidebar";
    case "sidebar-right":
      return "Right Rail";
    case "swiss-grid":
      return "Swiss Grid";
    case "timeline":
      return "Timeline";
  }
}
