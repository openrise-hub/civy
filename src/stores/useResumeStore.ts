import { create, type StateCreator } from "zustand";
import type {
  Item,
  ItemType,
  PersonalInfo,
  Resume,
  Section,
  SectionLayout,
} from "@/types/resume";
import { RESUME_LIMITS } from "@/constants/limits";
import { createEmptyResume, createResumeId } from "@/lib/resumes/defaults";

type SectionPresetKey = "experience" | "education" | "skills" | "summary" | "custom";

interface SectionPreset {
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
  tags: (id) => ({ id, visible: true, type: "tags", value: { items: [], display: "pill" } }),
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
    buildItems: () => [
      { id: createResumeId(), visible: true, type: "heading", value: "Job Title" },
      { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "", endDate: undefined } },
      {
        id: createResumeId(),
        visible: true,
        type: "description",
        value: "- Describe your key responsibilities and achievements\n- Add more bullet points as needed",
      },
    ],
  },
  education: {
    title: "Education",
    layout: "list",
    buildItems: () => [
      { id: createResumeId(), visible: true, type: "heading", value: "Degree / Program" },
      { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "", endDate: undefined } },
      {
        id: createResumeId(),
        visible: true,
        type: "description",
        value: "- Add relevant coursework, honors, or activities",
      },
    ],
  },
  skills: {
    title: "Skills",
    layout: "grid",
    columns: 3,
    buildItems: () => [
      {
        id: createResumeId(),
        visible: true,
        type: "tags",
        value: { items: ["Responsibility", "Teamwork", "Resilience"], display: "pill" },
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
        value: "Brief professional summary highlighting your background and goals.",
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
        value: "Add your content here\n\nUse - for bullet points\nUse 1. for numbered lists",
      },
    ],
  },
};

function resolveSectionPreset(type: string): SectionPreset {
  const key = type.toLowerCase();
  if (Object.hasOwn(SECTION_PRESETS, key)) {
    return SECTION_PRESETS[key as SectionPresetKey];
  }
  return SECTION_PRESETS.custom;
}

function reorderById<T extends { id: string }>(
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

function mapSectionItems(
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

function mergeItemUpdate(item: Item, data: Partial<Item>): Item {
  const merged = Object.assign({}, item, data);
  return merged;
}

interface ResumeStore {
  resume: Resume;
  activeSectionId: string | null;
  setActiveSectionId: (id: string | null) => void;
  setResume: (resume: Resume) => void;
  updatePersonal: (personal: Partial<PersonalInfo>) => void;
  updateMetadata: (metadata: Partial<Resume["metadata"]>) => void;
  setTemplate: (name: string) => void;
  addSection: (type?: string, title?: string) => void;
  removeSection: (sectionId: string) => void;
  reorderSections: (activeId: string, overId: string) => void;
  updateSection: (sectionId: string, data: Partial<Section>) => void;
  addItem: (sectionId: string, type: ItemType) => void;
  removeItem: (sectionId: string, itemId: string) => void;
  updateItem: (sectionId: string, itemId: string, data: Partial<Item>) => void;
  reorderItems: (sectionId: string, activeId: string, overId: string) => void;
  duplicateItem: (sectionId: string, itemId: string) => void;
}

type StoreSet = Parameters<StateCreator<ResumeStore>>[0];

function createSectionActions(
  set: StoreSet,
): Pick<ResumeStore, "addSection" | "removeSection" | "reorderSections" | "updateSection"> {
  return {
    addSection: (type = "custom", title?: string) => {
      set((state) => {
        if (state.resume.sections.length >= RESUME_LIMITS.MAX_SECTIONS) return {};
        const preset = resolveSectionPreset(type);
        const resolvedTitle = title && title.length > 0 ? title : preset.title;
        const newSection: Section = {
          id: createResumeId(),
          title: resolvedTitle,
          visible: true,
          content: {
            id: createResumeId(),
            layout: preset.layout,
            ...(preset.columns !== undefined ? { columns: preset.columns } : {}),
            items: preset.buildItems(),
          },
        };
        return {
          resume: {
            ...state.resume,
            sections: [...state.resume.sections, newSection],
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    removeSection: (sectionId) => {
      set((state) => ({
        resume: {
          ...state.resume,
          sections: state.resume.sections.filter((section) => section.id !== sectionId),
        },
      }));
    },
    reorderSections: (activeId, overId) => {
      set((state) => {
        const reordered = reorderById(state.resume.sections, activeId, overId);
        return reordered ? { resume: { ...state.resume, sections: reordered } } : {};
      });
    },
    updateSection: (sectionId, data) => {
      set((state) => ({
        resume: {
          ...state.resume,
          sections: state.resume.sections.map((section) =>
            section.id === sectionId ? { ...section, ...data } : section,
          ),
        },
      }));
    },
  };
}

function createItemActions(
  set: StoreSet,
): Pick<ResumeStore, "addItem" | "removeItem" | "updateItem" | "reorderItems" | "duplicateItem"> {
  return {
    addItem: (sectionId, type) => {
      set((state) => {
        const target = state.resume.sections.find((s) => s.id === sectionId);
        if (!target || target.content.items.length >= RESUME_LIMITS.MAX_ITEMS_PER_SECTION) return {};
        const newItem = createDefaultItem(type);
        return {
          resume: {
            ...state.resume,
            sections: mapSectionItems(state.resume.sections, sectionId, (items) => [...items, newItem]),
          },
        };
      });
    },
    removeItem: (sectionId, itemId) => {
      set((state) => ({
        resume: {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) =>
            items.filter((item) => item.id !== itemId),
          ),
        },
      }));
    },
    updateItem: (sectionId, itemId, data) => {
      set((state) => ({
        resume: {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) =>
            items.map((item) => (item.id === itemId ? mergeItemUpdate(item, data) : item)),
          ),
        },
      }));
    },
    reorderItems: (sectionId, activeId, overId) => {
      set((state) => ({
        resume: {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) =>
            reorderById(items, activeId, overId) ?? items,
          ),
        },
      }));
    },
    duplicateItem: (sectionId, itemId) => {
      set((state) => {
        const target = state.resume.sections.find((s) => s.id === sectionId);
        if (!target || target.content.items.length >= RESUME_LIMITS.MAX_ITEMS_PER_SECTION) return {};
        const index = target.content.items.findIndex((item) => item.id === itemId);
        const source = target.content.items[index];
        if (index === -1 || !source) return {};
        const cloned: Item = { ...structuredClone(source), id: createResumeId() };
        return {
          resume: {
            ...state.resume,
            sections: mapSectionItems(state.resume.sections, sectionId, (items) => {
              const next = [...items];
              next.splice(index + 1, 0, cloned);
              return next;
            }),
          },
        };
      });
    },
  };
}

export const useResumeStore = create<ResumeStore>((set) => ({
  resume: createEmptyResume(),
  activeSectionId: null,
  setActiveSectionId: (id) => {
    set({ activeSectionId: id });
  },
  setResume: (resume) => {
    set({ resume });
  },
  updatePersonal: (data) => {
    set((state) => ({
      resume: { ...state.resume, personal: { ...state.resume.personal, ...data } },
    }));
  },
  updateMetadata: (data) => {
    set((state) => ({
      resume: { ...state.resume, metadata: { ...state.resume.metadata, ...data } },
    }));
  },
  setTemplate: (name) => {
    set((state) => ({
      resume: {
        ...state.resume,
        metadata: { ...state.resume.metadata, template: name, templateConfig: undefined },
      },
    }));
  },
  ...createSectionActions(set),
  ...createItemActions(set),
}));
