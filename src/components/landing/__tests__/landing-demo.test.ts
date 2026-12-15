import { describe, expect, it } from "vitest";
import { templateRegistry } from "@/lib/templates/registry";
import {
  buildShowcaseResume,
  PHONE_COMPARE_TEMPLATE_IDS,
  PHONE_SHOWCASE_TEMPLATE_IDS,
  SHOWCASE_DEFAULTS,
  SHOWCASE_PERSONAS,
  SHOWCASE_TEMPLATES,
} from "../demo-resume-data";
import { buildCanonicalDemoQr, DEMO_QR_URL } from "../DemoQrCode";
import {
  createTransitionBubbles,
  stepTransitionBubbles,
} from "../liquid-bubble-physics";
import { getCellEasterGlyph } from "../paper-grid-canvas";
import { clampScrubPercent, computePointerPercent } from "../template-scrubber";
import { computeDemoTick, resolveStaticDemoState } from "../useLiveDemoLoop";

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

  it("keeps phone template pickers to a short list of registered templates", () => {
    expect([...PHONE_SHOWCASE_TEMPLATE_IDS]).toEqual(["modern", "executive", "classic", "minimal"]);
    expect(PHONE_COMPARE_TEMPLATE_IDS.length).toBeLessThanOrEqual(5);
    for (const id of [...PHONE_SHOWCASE_TEMPLATE_IDS, ...PHONE_COMPARE_TEMPLATE_IDS]) {
      expect(Object.keys(templateRegistry)).toContain(id);
    }
  });

  it("pins the static phone demo to a template the phone picker can display", () => {
    const frame = computeDemoTick(124);
    expect(frame.template).toBe(SHOWCASE_DEFAULTS.template);
    expect(resolveStaticDemoState(frame, PHONE_SHOWCASE_TEMPLATE_IDS).template).toBe("modern");
    const executive = { ...frame, template: "executive" };
    expect(resolveStaticDemoState(executive, PHONE_SHOWCASE_TEMPLATE_IDS)).toBe(executive);
    expect(resolveStaticDemoState(frame, [])).toBe(frame);
  });

  it("clamps template comparison scrub percentages safely within bounds", () => {
    expect(clampScrubPercent(0)).toBe(8);
    expect(clampScrubPercent(100)).toBe(92);
    expect(clampScrubPercent(Number.NaN)).toBe(50);
    expect(computePointerPercent(250, 100, 300)).toBe(50);
    expect(computePointerPercent(100, 100, 0)).toBe(50);
  });

  it("simulates directional multi-bubble metaball sweep between Compare and All templates", () => {
    const bubbles = createTransitionBubbles(22);
    expect(bubbles).toHaveLength(22);

    stepTransitionBubbles(bubbles, {
      width: 1200,
      height: 620,
      progress: 0,
      direction: 1,
      timeSec: 0,
    });
    const xAtStart = bubbles[0]?.x ?? 0;

    stepTransitionBubbles(bubbles, {
      width: 1200,
      height: 620,
      progress: 0.5,
      direction: 1,
      timeSec: 0.45,
    });
    const midRadius = bubbles[0]?.radius ?? 0;
    expect(midRadius).toBeGreaterThan(80);
    expect(bubbles[0]?.x ?? 0).toBeGreaterThan(xAtStart);

    stepTransitionBubbles(bubbles, {
      width: 1200,
      height: 620,
      progress: 1,
      direction: 1,
      timeSec: 0.92,
    });
    expect(bubbles[0]?.radius ?? 0).toBeCloseTo(0, 1);
  });

  it("deterministically reveals press marks across scattered paper grid cells", () => {
    const found: string[] = [];
    for (let col = 0; col < 30; col += 1) {
      for (let row = 0; row < 20; row += 1) {
        const glyph = getCellEasterGlyph(col, row);
        if (glyph) found.push(glyph);
      }
    }
    expect(found.length).toBeGreaterThan(5);
  });

  it("generates a canonical deterministic scannable QR code SVG path", () => {
    expect(DEMO_QR_URL).toBe("https://youtu.be/dQw4w9WgXcQ");
    const first = buildCanonicalDemoQr();
    const second = buildCanonicalDemoQr();
    expect(first).toEqual(second);
    expect(first.size).toBeGreaterThanOrEqual(25);
    expect(first.viewBoxSize).toBe(first.size + 4);
    expect(first.pathData).toContain("M2 2h1v1h-1z");
  });
});
