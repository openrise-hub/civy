import type { Item, ItemType, Section, SectionLayout, TagsItem } from "@/types/resume";
import { RESUME_LIMITS } from "@/constants/limits";
import { createResumeId } from "@/lib/resumes/defaults";

export type SectionPresetKey = "experience" | "education" | "skills" | "summary" | "custom";

export interface SectionPreset {
  title: string;
  layout: SectionLayout;
  columns?: number;
  buildItems: () => Item[];
}

const ITEM_FACTORIES: Record<ItemType, (id: string) => Item> = {
  "date-range": (id) => ({ id, visible: true, type: "date-range", value: { startDate: "", endDate: undefined } }),
  rating: (id) => ({ id, visible: true, type: "rating", value: { label: "Skill", score: 3, max: 5, display: "dots" } }),
  image: (id) => ({ id, visible: true, type: "image", value: { url: "", shape: "square" } }),
  link: (id) => ({ id, visible: true, type: "link", value: { label: "", url: "" } }),
  tags: (id) => ({ id, visible: true, type: "tags", value: { items: [], display: "text" } }),
  separator: (id) => ({ id, visible: true, type: "separator", value: null }),
  heading: (id) => ({ id, visible: true, type: "heading", value: "" }),
  "sub-heading": (id) => ({ id, visible: true, type: "sub-heading", value: "" }),
  description: (id) => ({ id, visible: true, type: "description", value: "" }),
  location: (id) => ({ id, visible: true, type: "location", value: "" }),
  phone: (id) => ({ id, visible: true, type: "phone", value: "" }),
  email: (id) => ({ id, visible: true, type: "email", value: "" }),
};

export function createDefaultItem(type: ItemType): Item {
  return ITEM_FACTORIES[type](createResumeId());
}

export function createGroupedItems(kind: "experience" | "education"): Item[] {
  if (kind === "education") {
    return [
      { id: createResumeId(), visible: true, type: "heading", value: "Degree / Program" },
      { id: createResumeId(), visible: true, type: "sub-heading", value: "University / Institution" },
      { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "", endDate: undefined } },
      {
        id: createResumeId(),
        visible: true,
        type: "description",
        value: "- Relevant coursework, honors, or activities",
      },
    ];
  }

  return [
    { id: createResumeId(), visible: true, type: "heading", value: "Job Title" },
    { id: createResumeId(), visible: true, type: "sub-heading", value: "Company / Organization" },
    { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "", endDate: undefined } },
    {
      id: createResumeId(),
      visible: true,
      type: "description",
      value: "- Describe your key responsibilities and measurable impact\n- Add more bullet points as needed",
    },
  ];
}

export const SECTION_TEMPLATES: Record<SectionPresetKey, { title: string; visible: boolean }> = {
  experience: { title: "Experience", visible: true },
  education: { title: "Education", visible: true },
  skills: { title: "Skills", visible: true },
  summary: { title: "Professional Summary", visible: true },
  custom: { title: "Custom Section", visible: true },
};

const SECTION_PRESETS: Record<SectionPresetKey, SectionPreset> = {
  experience: {
    title: "Experience",
    layout: "list",
    buildItems: () => createGroupedItems("experience"),
  },
  education: {
    title: "Education",
    layout: "list",
    buildItems: () => createGroupedItems("education"),
  },
  skills: {
    title: "Skills",
    layout: "list",
    buildItems: () => [
      {
        id: createResumeId(),
        visible: true,
        type: "tags",
        value: { items: ["TypeScript", "System Design", "Product Strategy"], display: "text" },
      },
    ],
  },
  summary: {
    title: "Professional Summary",
    layout: "list",
    buildItems: () => [
      {
        id: createResumeId(),
        visible: true,
        type: "description",
        value: "Brief professional summary highlighting your background and impact.",
      },
    ],
  },
  custom: {
    title: "Custom Section",
    layout: "list",
    buildItems: () => [
      {
        id: createResumeId(),
        visible: true,
        type: "description",
        value: "- Add your content here",
      },
    ],
  },
};

export function resolveSectionPreset(type: string): SectionPreset {
  const key = type.toLowerCase();
  if (Object.hasOwn(SECTION_PRESETS, key)) {
    return SECTION_PRESETS[key as SectionPresetKey];
  }
  return SECTION_PRESETS.custom;
}

export function reorderById<T extends { id: string }>(
  list: T[],
  activeId: string,
  overId: string,
): T[] | null {
  const oldIndex = list.findIndex((entry) => entry.id === activeId);
  const newIndex = list.findIndex((entry) => entry.id === overId);
  if (oldIndex === -1 || newIndex === -1) return null;

  const next = [...list];
  const moved = next[oldIndex];
  if (!moved) return null;

  next.splice(oldIndex, 1);
  next.splice(newIndex, 0, moved);
  return next;
}

export function mapSectionItems(
  sections: Section[],
  sectionId: string,
  updater: (items: Item[]) => Item[],
): Section[] {
  return sections.map((section) => {
    if (section.id !== sectionId) return section;
    return {
      ...section,
      content: {
        ...section.content,
        items: updater(section.content.items),
      },
    };
  });
}

export function mergeItemUpdate(item: Item, data: Partial<Item>): Item {
  return Object.assign({}, item, data);
}

export function appendSkillToSections(sections: Section[], keyword: string): Section[] | null {
  const normalized = keyword.trim();
  if (!normalized) return null;

  for (const section of sections) {
    const tagItem = section.content.items.find((item): item is TagsItem => item.type === "tags");
    if (!tagItem) continue;
    const exists = tagItem.value.items.some((s) => s.toLowerCase() === normalized.toLowerCase());
    if (exists) return null;
    return mapSectionItems(sections, section.id, (items) =>
      items.map((item) =>
        item.id === tagItem.id && item.type === "tags"
          ? { ...item, value: { ...item.value, items: [...item.value.items, normalized] } }
          : item,
      ),
    );
  }

  if (sections.length >= RESUME_LIMITS.MAX_SECTIONS) return null;
  const newSection: Section = {
    id: createResumeId(),
    title: "Skills",
    visible: true,
    content: {
      id: createResumeId(),
      layout: "list",
      items: [
        {
          id: createResumeId(),
          visible: true,
          type: "tags",
          value: { items: [normalized], display: "text" },
        },
      ],
    },
  };
  return [...sections, newSection];
}
