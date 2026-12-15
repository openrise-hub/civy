import { beforeEach, describe, expect, it, vi } from "vitest";
import { RESUME_LIMITS } from "@/constants/limits";
import { createEmptyResume } from "@/lib/resumes/defaults";
import type { Resume, Section } from "@/types/resume";
import {
  applyLibrarySelectionsToSections,
  buildCrossCvLibrary,
  classifySectionCategory,
  collectCurrentResumeFingerprints,
  splitSectionIntoEntryBlocks,
} from "../cross-cv-library";

const USER_ID = "user-xyz-789";
const EXCLUDE_ID = "11111111-1111-4111-8111-111111111111";

const mockGetAuthContext = vi.fn<() => Promise<{ ok: boolean; error?: string; user?: { id: string }; supabase?: { from: typeof mockFrom } }>>();
const mockFrom = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: () => mockGetAuthContext(),
}));

function makeSection(overrides: Partial<Section> & { id: string; title: string }): Section {
  return {
    visible: true,
    content: {
      id: `${overrides.id}-content`,
      layout: "list",
      items: [],
    },
    ...overrides,
  };
}

describe("cross-cv-library pure engine", () => {
  it("classifies multilingual section titles and tag fallback categories", () => {
    expect(classifySectionCategory("Work Experience", [])).toBe("experience");
    expect(classifySectionCategory("Experiencia Laboral", [])).toBe("experience");
    expect(classifySectionCategory("Образование", [])).toBe("education");
    expect(classifySectionCategory("Technical Stack", [])).toBe("skills");
    expect(classifySectionCategory("Professional Summary", [])).toBe("summary");
    expect(
      classifySectionCategory("Custom Grid", [
        { id: "t1", visible: true, type: "tags", value: { items: ["Go"], display: "text" } },
      ]),
    ).toBe("skills");
    expect(classifySectionCategory("Volunteering", [])).toBe("other");
  });

  it("splits heading-grouped, multi-description, multi-tags, and whole sections accurately", () => {
    const expSection = makeSection({
      id: "sec-exp",
      title: "Experience",
      content: {
        id: "c1",
        layout: "list",
        items: [
          { id: "h1", visible: true, type: "heading", value: "Staff Engineer" },
          { id: "s1", visible: true, type: "sub-heading", value: "Acme" },
          { id: "d1", visible: true, type: "description", value: "- Scaled infra" },
          { id: "h2", visible: true, type: "heading", value: "Senior Engineer" },
          { id: "s2", visible: true, type: "sub-heading", value: "Beta" },
        ],
      },
    });
    const expBlocks = splitSectionIntoEntryBlocks(expSection);
    expect(expBlocks).toHaveLength(2);
    expect(expBlocks[0]?.isWholeSection).toBe(false);
    expect(expBlocks[0]?.items).toHaveLength(3);
    expect(expBlocks[1]?.items).toHaveLength(2);

    const onboardingExpSection = makeSection({
      id: "sec-onb",
      title: "Experience",
      content: {
        id: "c2",
        layout: "list",
        items: [
          { id: "desc1", visible: true, type: "description", value: "Role A - Co A\n2023\n- Built X" },
          { id: "desc2", visible: true, type: "description", value: "Role B - Co B\n2021\n- Built Y" },
        ],
      },
    });
    expect(splitSectionIntoEntryBlocks(onboardingExpSection)).toHaveLength(2);

    const skillsSection = makeSection({
      id: "sec-sk",
      title: "Skills",
      content: {
        id: "c3",
        layout: "grid",
        items: [
          { id: "g1", visible: true, type: "tags", value: { name: "Backend", items: ["Node", "Go"], display: "text" } },
          { id: "g2", visible: true, type: "tags", value: { name: "Cloud", items: ["AWS"], display: "text" } },
        ],
      },
    });
    expect(splitSectionIntoEntryBlocks(skillsSection)).toHaveLength(2);

    const summarySection = makeSection({
      id: "sec-sum",
      title: "Summary",
      content: {
        id: "c4",
        layout: "list",
        items: [{ id: "sum1", visible: true, type: "description", value: "Systems architect." }],
      },
    });
    const sumBlocks = splitSectionIntoEntryBlocks(summarySection);
    expect(sumBlocks).toHaveLength(1);
    expect(sumBlocks[0]?.isWholeSection).toBe(true);
  });

  it("deduplicates identical entries across CVs and merges source provenance", () => {
    const sharedRole: Section = makeSection({
      id: "s-exp",
      title: "Experience",
      content: {
        id: "sc-1",
        layout: "list",
        items: [
          { id: "a1", visible: true, type: "heading", value: "Lead Engineer" },
          { id: "a2", visible: true, type: "sub-heading", value: "Nova Corp" },
        ],
      },
    });

    const library = buildCrossCvLibrary([
      { id: "cv-1", title: "Backend CV", updatedAt: "2026-10-01", sections: [sharedRole] },
      { id: "cv-2", title: "Staff CV", updatedAt: "2026-10-02", sections: [sharedRole] },
    ]);

    expect(library.entries).toHaveLength(1);
    expect(library.entries[0]?.sources.map((s) => s.resumeTitle)).toEqual(["Backend CV", "Staff CV"]);

    const openFingerprints = collectCurrentResumeFingerprints([sharedRole]);
    expect(openFingerprints.has(library.entries[0]!.fingerprint)).toBe(true);
  });

  it("inserts into target section or creates/merges sections while respecting limits and fresh IDs", () => {
    const lib = buildCrossCvLibrary([
      {
        id: "cv-a",
        title: "Frontend CV",
        updatedAt: "2026-10-01",
        sections: [
          makeSection({
            id: "src-exp",
            title: "Work History",
            content: {
              id: "src-c1",
              layout: "list",
              items: [
                { id: "orig-h", visible: true, type: "heading", value: "Frontend Lead" },
                { id: "orig-d", visible: true, type: "description", value: "- Built design system" },
              ],
            },
          }),
          makeSection({
            id: "src-cert",
            title: "Certifications",
            content: {
              id: "src-c2",
              layout: "grid",
              columns: 2,
              items: [{ id: "orig-cert", visible: true, type: "description", value: "AWS SAA" }],
            },
          }),
        ],
      },
    ]);

    const currentExp = makeSection({ id: "open-exp", title: "Experience" });
    const targeted = applyLibrarySelectionsToSections([currentExp], lib.entries.slice(0, 1), "open-exp");
    expect(targeted.insertedCount).toBe(1);
    expect(targeted.sections[0]?.content.items).toHaveLength(2);
    expect(targeted.sections[0]?.content.items[0]?.id).not.toBe("orig-h");

    const globalMerge = applyLibrarySelectionsToSections([currentExp], lib.entries, null);
    expect(globalMerge.insertedCount).toBe(2);
    expect(globalMerge.sections).toHaveLength(2);
    expect(globalMerge.sections[0]?.content.items).toHaveLength(2);
    expect(globalMerge.sections[1]?.title).toBe("Certifications");
    expect(globalMerge.sections[1]?.content.columns).toBe(2);

    const maxedItems = Array.from({ length: RESUME_LIMITS.MAX_ITEMS_PER_SECTION }, (_, idx) => ({
      id: `cap-${String(idx)}`,
      visible: true,
      type: "description" as const,
      value: "Full",
    }));
    const fullSection = makeSection({
      id: "full-sec",
      title: "Full",
      content: { id: "fc", layout: "list", items: maxedItems },
    });
    const overCap = applyLibrarySelectionsToSections([fullSection], lib.entries.slice(0, 1), "full-sec");
    expect(overCap.insertedCount).toBe(0);

    const maxSections = Array.from({ length: RESUME_LIMITS.MAX_SECTIONS }, (_, idx) =>
      makeSection({ id: `ms-${String(idx)}`, title: `Sec ${String(idx)}` }),
    );
    const overSecCap = applyLibrarySelectionsToSections(maxSections, [lib.entries[1]!], null);
    expect(overSecCap.insertedCount).toBe(0);
  });
});

describe("useResumeStore importLibraryEntries", () => {
  it("imports multiple entries atomically and reverts in one undo step", async () => {
    const { useResumeStore } = await import("@/stores/useResumeStore");
    const base: Resume = {
      ...createEmptyResume("carbon"),
      id: "open-cv",
      sections: [makeSection({ id: "exp-1", title: "Experience" })],
    };
    useResumeStore.getState().hydrateResume(base);

    const lib = buildCrossCvLibrary([
      {
        id: "other-cv",
        title: "AI CV",
        updatedAt: "2026-10-01",
        sections: [
          makeSection({
            id: "o-exp",
            title: "Experience",
            content: {
              id: "oc-1",
              layout: "list",
              items: [{ id: "oh-1", visible: true, type: "heading", value: "AI Architect" }],
            },
          }),
          makeSection({
            id: "o-proj",
            title: "Projects",
            content: {
              id: "oc-2",
              layout: "list",
              items: [{ id: "op-1", visible: true, type: "description", value: "Open-source compiler" }],
            },
          }),
        ],
      },
    ]);

    const count = useResumeStore.getState().importLibraryEntries(lib.entries, null);
    expect(count).toBe(2);
    expect(useResumeStore.getState().resume.sections).toHaveLength(2);
    expect(useResumeStore.getState().resume.sections[0]?.content.items).toHaveLength(1);

    useResumeStore.getState().undo();
    expect(useResumeStore.getState().resume.sections).toHaveLength(1);
    expect(useResumeStore.getState().resume.sections[0]?.content.items).toHaveLength(0);
  });
});

describe("getCrossCvLibrary server action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces authentication when caller is unauthenticated", async () => {
    mockGetAuthContext.mockResolvedValue({ ok: false, error: "Unauthorized" });
    const { getCrossCvLibrary } = await import("../library-actions");
    const res = await getCrossCvLibrary(EXCLUDE_ID);
    expect(res).toEqual({ ok: false, error: "auth" });
  });

  it("scopes query by user_id, non-deleted, excludes active CV, and migrates legacy items", async () => {
    const calls: { method: string; args: unknown[] }[] = [];
    const chain = {
      select: (cols: string) => { calls.push({ method: "select", args: [cols] }); return chain; },
      eq: (col: string, val: unknown) => { calls.push({ method: "eq", args: [col, val] }); return chain; },
      is: (col: string, val: unknown) => { calls.push({ method: "is", args: [col, val] }); return chain; },
      order: (col: string, opts: unknown) => { calls.push({ method: "order", args: [col, opts] }); return chain; },
      limit: (n: number) => { calls.push({ method: "limit", args: [n] }); return chain; },
      neq: (col: string, val: unknown) => {
        calls.push({ method: "neq", args: [col, val] });
        return Promise.resolve({
          data: [
            {
              id: "22222222-2222-4222-8222-222222222222",
              title: "Legacy CV",
              updated_at: "2026-10-05",
              data: {
                sections: [
                  {
                    id: "leg-sec",
                    title: "Experience",
                    visible: true,
                    content: {
                      id: "leg-c",
                      layout: "list",
                      items: [
                        { id: "leg-1", visible: true, type: "bullet", value: "Legacy bullet point" },
                      ],
                    },
                  },
                ],
              },
            },
          ],
          error: null,
        });
      },
    };
    mockFrom.mockReturnValue(chain);
    mockGetAuthContext.mockResolvedValue({
      ok: true,
      user: { id: USER_ID },
      supabase: { from: mockFrom },
    });

    const { getCrossCvLibrary } = await import("../library-actions");
    const result = await getCrossCvLibrary(EXCLUDE_ID);

    expect(calls).toContainEqual({ method: "eq", args: ["user_id", USER_ID] });
    expect(calls).toContainEqual({ method: "is", args: ["deleted_at", null] });
    expect(calls).toContainEqual({ method: "neq", args: ["id", EXCLUDE_ID] });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.library.entries).toHaveLength(1);
      expect(result.library.entries[0]?.items[0]?.type).toBe("description");
    }
  });
});
