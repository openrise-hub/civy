import { describe, expect, it } from "vitest";
import { templateRegistry } from "@/lib/templates/registry";
import {
  buildShowcaseResume,
  SHOWCASE_DEFAULTS,
  SHOWCASE_PERSONAS,
  SHOWCASE_TEMPLATES,
} from "../demo-resume-data";
import { clampScrubPercent, computePointerPercent } from "../template-scrubber";
import { computeDemoTick } from "../useLiveDemoLoop";

describe("landing demo and showcase data", () => {
  it("progresses through typing, AI polish, template swap, and section reorder cleanly", () => {
    const typing = computeDemoTick(10);
    expect(typing.activeField).toBe("name");
    expect(typing.statusText).toBe("Typing...");

    const polishPending = computeDemoTick(116);
    expect(polishPending.aiPolishing).toBe(true);
    expect(polishPending.aiPolished).toBe(false);

    const polished = computeDemoTick(124);
    expect(polished.aiPolished).toBe(true);
    expect(polished.experienceBullet).toBe(SHOWCASE_DEFAULTS.polishedBullet);

    const reordered = computeDemoTick(212);
    expect(reordered.reversedSections).toBe(true);
    expect(reordered.activeField).toBe("reorder");
  });

  it("builds valid resumes across all showcase personas and templates", () => {
    for (const persona of SHOWCASE_PERSONAS) {
      for (const tpl of SHOWCASE_TEMPLATES) {
        const resume = buildShowcaseResume(
          {
            fullName: persona.fullName,
            jobTitle: persona.jobTitle,
            experienceBullet: persona.bulletA1,
            template: tpl.id,
            reversedSections: false,
            email: persona.email,
          },
          persona.id,
        );
        expect(resume.personal.fullName).toBe(persona.fullName);
        expect(resume.metadata.template).toBe(tpl.id);
        expect(resume.sections).toHaveLength(3);
      }
    }
    expect(SHOWCASE_TEMPLATES.map((tpl): string => tpl.id)).not.toContain("dark");

    const lightTemplateIds = Object.keys(templateRegistry).filter((id) => id !== "dark");
    const skillDisplays = new Set(
      lightTemplateIds.map((templateId): string => {
        const built = buildShowcaseResume(
          {
            fullName: SHOWCASE_DEFAULTS.fullName,
            jobTitle: SHOWCASE_DEFAULTS.jobTitle,
            experienceBullet: SHOWCASE_DEFAULTS.plainBullet,
            template: templateId,
            reversedSections: false,
          },
          "architect",
        );
        const skillsSec = built.sections.find((sec) => sec.id === "sec-skills");
        const firstTag = skillsSec?.content.items[0];
        return firstTag?.type === "tags" ? firstTag.value.display : "";
      }),
    );
    expect(skillDisplays.size).toBeGreaterThanOrEqual(8);
  });

  it("clamps template comparison scrub percentages safely within bounds", () => {
    expect(clampScrubPercent(0)).toBe(8);
    expect(clampScrubPercent(100)).toBe(92);
    expect(clampScrubPercent(Number.NaN)).toBe(50);
    expect(computePointerPercent(250, 100, 300)).toBe(50);
    expect(computePointerPercent(100, 100, 0)).toBe(50);
  });
});
