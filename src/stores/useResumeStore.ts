import { create, type StateCreator } from "zustand";
import type { CoverLetterData, Item, ItemType, PersonalInfo, Resume, Section, TagsItem } from "@/types/resume";
import { RESUME_LIMITS } from "@/constants/limits";
import { createEmptyResume, createResumeId } from "@/lib/resumes/defaults";
import {
  createDefaultItem,
  createGroupedItems,
  mapSectionItems,
  mergeItemUpdate,
  reorderById,
  resolveSectionPreset,
  SECTION_TEMPLATES,
} from "./resume-presets";

export { createDefaultItem, SECTION_TEMPLATES };

const MAX_HISTORY = 50;
const COALESCE_WINDOW_MS = 900;

interface FocusRequest {
  target: string;
  nonce: number;
}

interface ResumeStore {
  resume: Resume;
  past: Resume[];
  future: Resume[];
  lastChangeAt: number;
  activeSectionId: string | null;
  lastAddedSectionId: string | null;
  focusRequest: FocusRequest | null;
  setActiveSectionId: (id: string | null) => void;
  clearLastAddedSection: () => void;
  requestFocus: (target: string) => void;
  hydrateResume: (resume: Resume) => void;
  setResume: (resume: Resume) => void;
  undo: () => void;
  redo: () => void;
  updatePersonal: (personal: Partial<PersonalInfo>) => void;
  updateMetadata: (metadata: Partial<Resume["metadata"]>) => void;
  updateCoverLetter: (letter: Partial<CoverLetterData>) => void;
  setTemplate: (name: string) => void;
  addSection: (type?: string, title?: string) => void;
  removeSection: (sectionId: string) => void;
  reorderSections: (activeId: string, overId: string) => void;
  updateSection: (sectionId: string, data: Partial<Section>) => void;
  addItem: (sectionId: string, type: ItemType) => void;
  addGroupedEntry: (sectionId: string, kind: "experience" | "education") => void;
  removeItem: (sectionId: string, itemId: string) => void;
  updateItem: (sectionId: string, itemId: string, data: Partial<Item>) => void;
  reorderItems: (sectionId: string, activeId: string, overId: string) => void;
  duplicateItem: (sectionId: string, itemId: string) => void;
  addSkillKeyword: (keyword: string) => boolean;
}

type StoreSet = Parameters<StateCreator<ResumeStore>>[0];

function pushHistory(
  state: ResumeStore,
  nextResume: Resume,
  coalesce = false,
): Pick<ResumeStore, "resume" | "past" | "future" | "lastChangeAt"> {
  const now = Date.now();
  const shouldCoalesce = coalesce && state.past.length > 0 && now - state.lastChangeAt < COALESCE_WINDOW_MS;
  const nextPast = shouldCoalesce
    ? state.past
    : [...state.past.slice(-(MAX_HISTORY - 1)), state.resume];
  return {
    resume: nextResume,
    past: nextPast,
    future: [],
    lastChangeAt: now,
  };
}

function appendSkillToSections(sections: Section[], keyword: string): Section[] | null {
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
      layout: "grid",
      columns: 3,
      items: [
        {
          id: createResumeId(),
          visible: true,
          type: "tags",
          value: { items: [normalized], display: "pill" },
        },
      ],
    },
  };
  return [...sections, newSection];
}

function createSectionActions(
  set: StoreSet,
): Pick<ResumeStore, "addSection" | "removeSection" | "reorderSections" | "updateSection"> {
  return {
    addSection: (type = "custom", title?: string) => {
      set((state) => {
        if (state.resume.sections.length >= RESUME_LIMITS.MAX_SECTIONS) return {};
        const preset = resolveSectionPreset(type);
        const resolvedTitle = title && title.length > 0 ? title : preset.title;
        const newId = createResumeId();
        const newSection: Section = {
          id: newId,
          title: resolvedTitle,
          visible: true,
          content: {
            id: createResumeId(),
            layout: preset.layout,
            ...(preset.columns !== undefined ? { columns: preset.columns } : {}),
            items: preset.buildItems(),
          },
        };
        const nextResume: Resume = {
          ...state.resume,
          sections: [...state.resume.sections, newSection],
          updatedAt: new Date().toISOString(),
        };
        return {
          ...pushHistory(state, nextResume),
          lastAddedSectionId: newId,
          activeSectionId: newId,
        };
      });
    },
    removeSection: (sectionId) => {
      set((state) =>
        pushHistory(state, {
          ...state.resume,
          sections: state.resume.sections.filter((section) => section.id !== sectionId),
        }),
      );
    },
    reorderSections: (activeId, overId) => {
      set((state) => {
        const reordered = reorderById(state.resume.sections, activeId, overId);
        return reordered ? pushHistory(state, { ...state.resume, sections: reordered }) : {};
      });
    },
    updateSection: (sectionId, data) => {
      set((state) =>
        pushHistory(
          state,
          {
            ...state.resume,
            sections: state.resume.sections.map((section) =>
              section.id === sectionId ? { ...section, ...data } : section,
            ),
          },
          true,
        ),
      );
    },
  };
}

function createItemActions(
  set: StoreSet,
): Pick<
  ResumeStore,
  "addItem" | "addGroupedEntry" | "removeItem" | "updateItem" | "reorderItems" | "duplicateItem"
> {
  return {
    addItem: (sectionId, type) => {
      set((state) => {
        const target = state.resume.sections.find((s) => s.id === sectionId);
        if (!target || target.content.items.length >= RESUME_LIMITS.MAX_ITEMS_PER_SECTION) return {};
        const newItem = createDefaultItem(type);
        return pushHistory(state, {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) => [...items, newItem]),
        });
      });
    },
    addGroupedEntry: (sectionId, kind) => {
      set((state) => {
        const target = state.resume.sections.find((s) => s.id === sectionId);
        const batch = createGroupedItems(kind);
        if (!target || target.content.items.length + batch.length > RESUME_LIMITS.MAX_ITEMS_PER_SECTION) {
          return {};
        }
        return pushHistory(state, {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) => [...items, ...batch]),
        });
      });
    },
    removeItem: (sectionId, itemId) => {
      set((state) =>
        pushHistory(state, {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) =>
            items.filter((item) => item.id !== itemId),
          ),
        }),
      );
    },
    updateItem: (sectionId, itemId, data) => {
      set((state) =>
        pushHistory(
          state,
          {
            ...state.resume,
            sections: mapSectionItems(state.resume.sections, sectionId, (items) =>
              items.map((item) => (item.id === itemId ? mergeItemUpdate(item, data) : item)),
            ),
          },
          true,
        ),
      );
    },
    reorderItems: (sectionId, activeId, overId) => {
      set((state) => {
        const nextSections = mapSectionItems(state.resume.sections, sectionId, (items) =>
          reorderById(items, activeId, overId) ?? items,
        );
        return pushHistory(state, { ...state.resume, sections: nextSections });
      });
    },
    duplicateItem: (sectionId, itemId) => {
      set((state) => {
        const target = state.resume.sections.find((s) => s.id === sectionId);
        if (!target || target.content.items.length >= RESUME_LIMITS.MAX_ITEMS_PER_SECTION) return {};
        const index = target.content.items.findIndex((item) => item.id === itemId);
        const source = target.content.items[index];
        if (index === -1 || !source) return {};
        const cloned: Item = { ...structuredClone(source), id: createResumeId() };
        return pushHistory(state, {
          ...state.resume,
          sections: mapSectionItems(state.resume.sections, sectionId, (items) => {
            const next = [...items];
            next.splice(index + 1, 0, cloned);
            return next;
          }),
        });
      });
    },
  };
}

function createBlankCoverLetter(): CoverLetterData {
  return {
    recipientName: "",
    companyName: "",
    roleTitle: "",
    date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    salutation: "Dear Hiring Team,",
    body: "",
    signOff: "Sincerely,",
  };
}

export const useResumeStore = create<ResumeStore>((set) => ({
  resume: createEmptyResume(),
  past: [],
  future: [],
  lastChangeAt: 0,
  activeSectionId: null,
  lastAddedSectionId: null,
  focusRequest: null,
  setActiveSectionId: (id) => { set({ activeSectionId: id }); },
  clearLastAddedSection: () => { set({ lastAddedSectionId: null }); },
  requestFocus: (target) => {
    set({
      focusRequest: { target, nonce: Date.now() },
      activeSectionId: target === "personal" ? null : target,
    });
  },
  hydrateResume: (resume) => {
    set({ resume, past: [], future: [], lastChangeAt: 0, lastAddedSectionId: null });
  },
  setResume: (resume) => {
    set((state) => pushHistory(state, resume));
  },
  undo: () => {
    set((state) => {
      const previous = state.past[state.past.length - 1];
      if (!previous) return {};
      return {
        resume: previous,
        past: state.past.slice(0, -1),
        future: [state.resume, ...state.future].slice(0, MAX_HISTORY),
        lastChangeAt: 0,
      };
    });
  },
  redo: () => {
    set((state) => {
      const next = state.future[0];
      if (!next) return {};
      return {
        resume: next,
        past: [...state.past, state.resume].slice(-MAX_HISTORY),
        future: state.future.slice(1),
        lastChangeAt: 0,
      };
    });
  },
  updatePersonal: (data) => {
    set((state) =>
      pushHistory(state, { ...state.resume, personal: { ...state.resume.personal, ...data } }, true),
    );
  },
  updateMetadata: (data) => {
    set((state) =>
      pushHistory(state, { ...state.resume, metadata: { ...state.resume.metadata, ...data } }),
    );
  },
  updateCoverLetter: (data) => {
    set((state) => {
      const current = state.resume.coverLetter ?? createBlankCoverLetter();
      return pushHistory(state, { ...state.resume, coverLetter: { ...current, ...data } }, true);
    });
  },
  setTemplate: (name) => {
    set((state) =>
      pushHistory(state, {
        ...state.resume,
        metadata: { ...state.resume.metadata, template: name, templateConfig: undefined },
      }),
    );
  },
  addSkillKeyword: (keyword) => {
    let added = false;
    set((state) => {
      const nextSections = appendSkillToSections(state.resume.sections, keyword);
      if (!nextSections) return {};
      added = true;
      return pushHistory(state, { ...state.resume, sections: nextSections });
    });
    return added;
  },
  ...createSectionActions(set),
  ...createItemActions(set),
}));
