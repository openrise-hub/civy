import { describe, expect, it } from "vitest";
import { saveResumeUpdatesSchema } from "../resume-schema";
import { sanitizePublicResumeData } from "../public-sanitizer";
import { serializeResumeToText } from "../serialize";
import { hydrateResumeFromRecord } from "../hydrate";
import { createDefaultMetadata, createEmptyResume, isShareSlug, isUuid } from "../defaults";

describe("Resume schemas, hydration, sanitization, and serialization", () => {
  it("validates UUIDs and share slugs strictly", () => {
    expect(isUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isShareSlug("abc12345XYZ")).toBe(true);
    expect(isShareSlug("../escape")).toBe(false);
    expect(isShareSlug("bad_slug")).toBe(false);
  });

  it("rejects javascript: URLs and oversized fields in saveResumeUpdatesSchema", () => {
    const xssPayload = {
      data: {
        personal: {
          fullName: "Jane Doe",
          details: [
            { id: "1", visible: true, type: "link", value: { label: "Bad", url: "javascript:alert(1)" } },
          ],
        },
        sections: [],
      },
    };
    expect(saveResumeUpdatesSchema.safeParse(xssPayload).success).toBe(false);

    const validPayload = {
      title: "Senior Engineer Resume",
      data: {
        metadata: createDefaultMetadata("modern"),
        personal: {
          fullName: "Jane Doe",
          details: [
            { id: "1", visible: true, type: "link", value: { label: "Site", url: "https://example.com" } },
          ],
        },
        sections: [],
      },
    };
    expect(saveResumeUpdatesSchema.safeParse(validPayload).success).toBe(true);
  });

  it("strips hidden sections and hidden items in sanitizePublicResumeData", () => {
    const raw = {
      personal: {
        fullName: "Jane Doe",
        details: [
          { id: "d1", visible: true, type: "email", value: "public@example.com" },
          { id: "d2", visible: false, type: "phone", value: "+1-555-0199" },
        ],
      },
      sections: [
        {
          id: "s1",
          title: "Experience",
          visible: true,
          content: {
            id: "c1",
            layout: "list",
            items: [
              { id: "i1", visible: true, type: "heading", value: "Public Role" },
              { id: "i2", visible: false, type: "description", value: "Private Notes" },
            ],
          },
        },
        {
          id: "s2",
          title: "Draft Notes",
          visible: false,
          content: {
            id: "c2",
            layout: "list",
            items: [{ id: "i3", visible: true, type: "description", value: "Secret" }],
          },
        },
      ],
    };

    const sanitized = sanitizePublicResumeData(raw);
    const personal = sanitized.personal as { details: { id: string }[] };
    const sections = sanitized.sections as { id: string; content: { items: { id: string }[] } }[];

    expect(personal.details.map((d) => d.id)).toEqual(["d1"]);
    expect(sections.map((s) => s.id)).toEqual(["s1"]);
    expect(sections[0]?.content.items.map((i) => i.id)).toEqual(["i1"]);
  });

  it("serializes only visible non-separator resume content to text", () => {
    const resume = createEmptyResume();
    resume.personal.fullName = "Alex Morgan";
    resume.personal.jobTitle = "Staff Engineer";
    resume.sections = [
      {
        id: "s1",
        title: "Experience",
        visible: true,
        content: {
          id: "c1",
          layout: "list",
          items: [
            { id: "i1", visible: true, type: "heading", value: "Acme Corp" },
            { id: "i2", visible: true, type: "date-range", value: { startDate: "2022-01", endDate: undefined } },
            { id: "i3", visible: true, type: "separator", value: null },
            { id: "i4", visible: false, type: "description", value: "Hidden" },
          ],
        },
      },
    ];

    const text = serializeResumeToText(resume);
    expect(text).toContain("Alex Morgan");
    expect(text).toContain("EXPERIENCE");
    expect(text).toContain("Acme Corp");
    expect(text).toContain("2022-01 - Present");
    expect(text).not.toContain("Hidden");
  });

  it("migrates legacy item types and merges legacy tag items during hydration", () => {
    const hydrated = hydrateResumeFromRecord({
      id: "r1",
      title: "Legacy CV",
      isPublic: false,
      migrateLegacy: true,
      data: {
        sections: [
          {
            id: "s1",
            title: "Skills",
            visible: true,
            content: {
              id: "c1",
              layout: "list",
              items: [
                { id: "1", visible: true, type: "text", value: "Summary" },
                { id: "2", visible: true, type: "tag", value: "TypeScript" },
                { id: "3", visible: true, type: "tag", value: "React" },
                { id: "4", visible: true, type: "date-range", value: { startDate: "2020-01", endDate: "Present" } },
              ],
            },
          },
        ],
      },
    });

    const items = hydrated.sections[0]?.content.items ?? [];
    expect(items[0]?.type).toBe("description");
    expect(items[1]?.type).toBe("tags");
    expect(items[1]?.type === "tags" ? items[1].value.items : []).toEqual(["TypeScript", "React"]);
    expect(items[2]?.type === "date-range" ? items[2].value.endDate : "nope").toBeUndefined();
  });
});
