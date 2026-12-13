import { describe, expect, it } from "vitest";
import { createEmptyResume } from "../defaults";
import { computeResumeReadiness } from "../readiness";

describe("computeResumeReadiness", () => {
  it("identifies a brand-new empty resume as blank with 0% completion", () => {
    const empty = createEmptyResume("modern");
    const result = computeResumeReadiness(empty);
    expect(result.isBlank).toBe(true);
    expect(result.completed).toBe(0);
    expect(result.total).toBe(5);
    expect(result.percent).toBe(0);
    expect(result.wordCount).toBe(0);
  });

  it("calculates completed sections and word counts accurately", () => {
    const resume = createEmptyResume("modern");
    resume.personal.fullName = "Clara Lindqvist";
    resume.personal.jobTitle = "Product Designer";
    resume.personal.details = [
      { id: "d1", visible: true, type: "email", value: "clara@example.com" },
    ];
    resume.sections = [
      {
        id: "s1",
        title: "Experience",
        visible: true,
        content: {
          id: "c1",
          layout: "list",
          items: [
            { id: "i1", visible: true, type: "heading", value: "Lead Designer" },
            { id: "i2", visible: true, type: "description", value: "Shipped design system across three products" },
          ],
        },
      },
      {
        id: "s2",
        title: "Skills",
        visible: true,
        content: {
          id: "c2",
          layout: "list",
          items: [
            { id: "i3", visible: true, type: "tags", value: { items: ["Figma", "TypeScript"], display: "pill" } },
          ],
        },
      },
    ];

    const result = computeResumeReadiness(resume);
    expect(result.isBlank).toBe(false);
    expect(result.completed).toBe(3);
    expect(result.percent).toBe(60);
    expect(result.wordCount).toBeGreaterThanOrEqual(13);
    expect(result.checks.find((c) => c.key === "personal")?.done).toBe(true);
    expect(result.checks.find((c) => c.key === "experience")?.done).toBe(true);
    expect(result.checks.find((c) => c.key === "skills")?.done).toBe(true);
    expect(result.checks.find((c) => c.key === "education")?.done).toBe(false);
  });
});
