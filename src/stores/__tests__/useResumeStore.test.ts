import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultItem, useResumeStore } from "../useResumeStore";
import { createEmptyResume } from "@/lib/resumes/defaults";
import { RESUME_LIMITS } from "@/constants/limits";
import type { ItemType } from "@/types/resume";

const ALL_ITEM_TYPES: readonly ItemType[] = [
  "heading",
  "sub-heading",
  "description",
  "date-range",
  "location",
  "phone",
  "email",
  "link",
  "rating",
  "image",
  "separator",
  "tags",
];

describe("useResumeStore state transitions", () => {
  beforeEach(() => {
    useResumeStore.setState({
      resume: createEmptyResume(),
      activeSectionId: null,
      lastAddedSectionId: null,
      focusRequest: null,
      past: [],
      future: [],
      lastChangeAt: 0,
    });
  });

  it("creates valid default items for every ItemType variant", () => {
    for (const type of ALL_ITEM_TYPES) {
      const item = createDefaultItem(type);
      expect(item.type).toBe(type);
      expect(item.visible).toBe(true);
      expect(item.id.length).toBeGreaterThan(0);
    }
  });

  it("adds, reorders, updates, and removes sections within MAX_SECTIONS limit", () => {
    const store = useResumeStore.getState();
    store.addSection("experience", "Work History");
    store.addSection("skills", "Core Skills");

    const afterAdd = useResumeStore.getState().resume.sections;
    expect(afterAdd.map((s) => s.title)).toEqual(["Work History", "Core Skills"]);

    const firstId = afterAdd[0]?.id ?? "";
    const secondId = afterAdd[1]?.id ?? "";
    useResumeStore.getState().reorderSections(firstId, secondId);
    expect(useResumeStore.getState().resume.sections.map((s) => s.id)).toEqual([secondId, firstId]);

    useResumeStore.getState().removeSection(firstId);
    expect(useResumeStore.getState().resume.sections).toHaveLength(1);

    for (let i = 0; i < RESUME_LIMITS.MAX_SECTIONS + 5; i++) {
      useResumeStore.getState().addSection("custom", `Extra ${String(i)}`);
    }
    expect(useResumeStore.getState().resume.sections).toHaveLength(RESUME_LIMITS.MAX_SECTIONS);
  });

  it("adds, updates, duplicates, and removes items inside a section", () => {
    useResumeStore.getState().addSection("custom", "Projects");
    const sectionId = useResumeStore.getState().resume.sections[0]?.id ?? "";

    useResumeStore.getState().addItem(sectionId, "heading");
    const itemsAfterAdd = useResumeStore.getState().resume.sections[0]?.content.items ?? [];
    const addedItem = itemsAfterAdd[itemsAfterAdd.length - 1];
    expect(addedItem?.type).toBe("heading");

    const itemId = addedItem?.id ?? "";
    useResumeStore.getState().updateItem(sectionId, itemId, { value: "Civy Builder" });
    const updated = useResumeStore.getState().resume.sections[0]?.content.items.find((i) => i.id === itemId);
    expect(updated?.type === "heading" ? updated.value : "").toBe("Civy Builder");

    const countBeforeDup = useResumeStore.getState().resume.sections[0]?.content.items.length ?? 0;
    useResumeStore.getState().duplicateItem(sectionId, itemId);
    const afterDup = useResumeStore.getState().resume.sections[0]?.content.items ?? [];
    expect(afterDup).toHaveLength(countBeforeDup + 1);
    expect(afterDup[afterDup.length - 1]?.id).not.toBe(itemId);

    useResumeStore.getState().removeItem(sectionId, itemId);
    expect(useResumeStore.getState().resume.sections[0]?.content.items).toHaveLength(countBeforeDup);
  });

  it("clears templateConfig overrides when switching templates", () => {
    useResumeStore.getState().updateMetadata({ templateConfig: {} });
    expect(useResumeStore.getState().resume.metadata.templateConfig).toBeDefined();

    useResumeStore.getState().setTemplate("classic");
    expect(useResumeStore.getState().resume.metadata.template).toBe("classic");
    expect(useResumeStore.getState().resume.metadata.templateConfig).toBeUndefined();
  });

  it("supports undo and redo across discrete edits and hydrateResume clears history", () => {
    useResumeStore.getState().addSection("experience", "Experience");
    expect(useResumeStore.getState().resume.sections).toHaveLength(1);
    expect(useResumeStore.getState().past).toHaveLength(1);

    useResumeStore.getState().undo();
    expect(useResumeStore.getState().resume.sections).toHaveLength(0);
    expect(useResumeStore.getState().future).toHaveLength(1);

    useResumeStore.getState().redo();
    expect(useResumeStore.getState().resume.sections).toHaveLength(1);

    useResumeStore.getState().hydrateResume(createEmptyResume("minimal"));
    expect(useResumeStore.getState().past).toHaveLength(0);
    expect(useResumeStore.getState().future).toHaveLength(0);
    expect(useResumeStore.getState().resume.metadata.template).toBe("minimal");
  });

  it("adds grouped role entries and inserts unique skill keywords", () => {
    useResumeStore.getState().addSection("experience", "Experience");
    const sectionId = useResumeStore.getState().resume.sections[0]?.id ?? "";
    const beforeCount = useResumeStore.getState().resume.sections[0]?.content.items.length ?? 0;

    useResumeStore.getState().addGroupedEntry(sectionId, "experience");
    const afterItems = useResumeStore.getState().resume.sections[0]?.content.items ?? [];
    expect(afterItems.length).toBe(beforeCount + 4);

    useResumeStore.getState().addSkillKeyword("TypeScript");
    useResumeStore.getState().addSkillKeyword("typescript");
    useResumeStore.getState().addSkillKeyword("GraphQL");

    const skillsSection = useResumeStore.getState().resume.sections.find((s) => s.title === "Skills");
    const tagsItem = skillsSection?.content.items.find((i) => i.type === "tags");
    expect(tagsItem?.type === "tags" ? tagsItem.value.items : []).toEqual(["TypeScript", "GraphQL"]);
  });
});
