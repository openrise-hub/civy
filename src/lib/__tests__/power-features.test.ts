import { describe, expect, it } from "vitest";
import { parseInlineTokens, stripInlineFormatting } from "@/lib/inline-format";
import { isLinkedInPdfText, parseLinkedInPdfText } from "@/lib/resumes/linkedin-parser";
import { serializeResumeToJsonResume } from "@/lib/resumes/json-resume-export";
import { generateResumeDocxBlob } from "@/lib/resumes/docx-export";
import { applyBulletDiffLine, computeBulletDiffs } from "@/lib/resumes/ats-diff";
import { sanitizePublicResumeData } from "@/lib/resumes/public-sanitizer";
import {
  generateReviewToken,
  hashPasscode,
  isShareLinkExpired,
  sanitizeReferrerSource,
  signUnlockCookie,
  verifyPasscode,
  verifyReviewToken,
  verifyUnlockCookie,
} from "@/lib/resumes/share-privacy";
import {
  generatePersonalToken,
  parsePersonalToken,
  verifyTokenSecret,
} from "@/lib/api/personal-token";
import { applyAutoFitStep, detectFitLevel } from "@/lib/templates/layout-presets";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { createEmptyResume } from "@/lib/resumes/defaults";
import type { Resume } from "@/types/resume";

function makeSampleResume(): Resume {
  const base = createEmptyResume("modern");
  return {
    ...base,
    title: "Principal Engineer",
    personal: {
      fullName: "Elena Rostova",
      jobTitle: "Staff Software Engineer",
      details: [
        { id: "d1", visible: true, type: "email", value: "elena@example.com" },
        { id: "d2", visible: true, type: "phone", value: "+1 555-0100" },
        { id: "d3", visible: true, type: "location", value: "Zurich, Switzerland" },
        { id: "d4", visible: true, type: "link", value: { label: "GitHub", url: "https://github.com/elena" } },
      ],
    },
    sections: [
      {
        id: "sec-exp",
        title: "Experience",
        visible: true,
        content: {
          id: "c-exp",
          layout: "list",
          items: [
            { id: "i1", visible: true, type: "heading", value: "Staff Software Engineer" },
            { id: "i2", visible: true, type: "sub-heading", value: "Helvetia Systems" },
            { id: "i3", visible: true, type: "date-range", value: { startDate: "2022-01" } },
            {
              id: "i4",
              visible: true,
              type: "description",
              value:
                "- Built **distributed billing pipeline** handling 2M daily events across *12 regions*\n- Shipped [API docs](https://docs.example.com) and reduced onboarding time by 40%",
            },
          ],
        },
      },
      {
        id: "sec-skills",
        title: "Skills",
        visible: true,
        content: {
          id: "c-skills",
          layout: "grid",
          items: [
            { id: "s1", visible: true, type: "tags", value: { items: ["TypeScript", "Go", "PostgreSQL"], display: "pill" } },
          ],
        },
      },
    ],
  };
}

describe("inline markdown formatting", () => {
  it("parses bold, italic, and safe links while neutralizing unsafe protocols", () => {
    const tokens = parseInlineTokens(
      "Led **platform rewrite** with *zero downtime* ([Demo](https://civy.live) and [Bad](javascript:alert(1)))",
    );
    expect(tokens).toContainEqual({ kind: "bold", text: "platform rewrite" });
    expect(tokens).toContainEqual({ kind: "italic", text: "zero downtime" });
    expect(tokens).toContainEqual({ kind: "link", label: "Demo", href: "https://civy.live/" });
    expect(tokens).toContainEqual({ kind: "text", text: "Bad" });
    expect(stripInlineFormatting("Built **fast** [app](https://civy.live)")).toBe("Built fast app");
  });
});

describe("LinkedIn PDF, JSON Resume export, and DOCX export", () => {
  it("detects and structures LinkedIn Save to PDF text", () => {
    const linkedInSample = [
      "Contact",
      "elena@example.com",
      "www.linkedin.com/in/elenarostova (LinkedIn)",
      "Top Skills",
      "TypeScript",
      "Distributed Systems",
      "Elena Rostova",
      "Staff Software Engineer",
      "Zurich, Switzerland",
      "Summary",
      "Building reliable financial infrastructure.",
      "Experience",
      "Helvetia Systems",
      "Staff Engineer",
      "January 2022 - Present (3 years)",
      "Led core payment routing migration.",
      "Education",
      "ETH Zurich",
      "MSc Computer Science",
      "2016 - 2018",
      "Page 1 of 2",
    ].join("\n");

    expect(isLinkedInPdfText(linkedInSample)).toBe(true);
    const draft = parseLinkedInPdfText(linkedInSample, "LinkedIn");
    expect(draft.data.personal.details.some((d) => d.type === "email")).toBe(true);
    expect(draft.data.sections.map((s) => s.title)).toContain("Experience");
    expect(draft.data.sections.map((s) => s.title)).toContain("Skills");
  });

  it("serializes a resume to valid JSON Resume schema and DOCX blob", async () => {
    const resume = makeSampleResume();
    const jsonResume = JSON.parse(serializeResumeToJsonResume(resume)) as {
      basics: { name: string; email: string };
      work: { position: string; highlights: string[] }[];
      skills: { keywords: string[] }[];
    };

    expect(jsonResume.basics.name).toBe("Elena Rostova");
    expect(jsonResume.basics.email).toBe("elena@example.com");
    expect(jsonResume.work[0]?.position).toBe("Staff Software Engineer");
    expect(jsonResume.work[0]?.highlights[0]).toContain("distributed billing pipeline");
    expect(jsonResume.skills[0]?.keywords).toContain("TypeScript");

    const docxBlob = await generateResumeDocxBlob(resume);
    const header = new Uint8Array(await docxBlob.arrayBuffer()).slice(0, 2);
    expect(docxBlob.size).toBeGreaterThan(1000);
    expect(header[0]).toBe(0x50);
    expect(header[1]).toBe(0x4b);
  });
});

describe("ATS bullet diff matching and auto-fit steps", () => {
  it("matches rewritten bullets back to source resume lines and applies replacements", () => {
    const resume = makeSampleResume();
    const rewritten =
      "- Architected distributed billing pipeline processing 2M daily events across 12 global regions\n- Published interactive API documentation cutting developer onboarding time by 40%";
    const diffs = computeBulletDiffs(resume, rewritten);
    expect(diffs.length).toBeGreaterThanOrEqual(1);
    const first = diffs[0];
    expect(first?.sectionId).toBe("sec-exp");
    if (first) {
      const updated = applyBulletDiffLine("- old line\n- second line", 0, first.suggested);
      expect(updated.startsWith("- ")).toBe(true);
    }
  });

  it("advances auto-fit tightness across levels 1 to 3", () => {
    const base = resolveTemplateConfig("modern");
    expect(detectFitLevel(base)).toBe(0);
    const step1 = resolveTemplateConfig("modern", applyAutoFitStep(base, undefined, 1));
    expect(detectFitLevel(step1)).toBe(1);
    const step3 = resolveTemplateConfig("modern", applyAutoFitStep(base, undefined, 3));
    expect(detectFitLevel(step3)).toBe(3);
  });
});

describe("share privacy, passcode security, and personal API tokens", () => {
  it("hashes/verifies passcodes, unlock cookies, expiry, review tokens, and sanitizes private fields", () => {
    const hash = hashPasscode("secret-42");
    expect(verifyPasscode("secret-42", hash)).toBe(true);
    expect(verifyPasscode("wrong", hash)).toBe(false);

    const cookie = signUnlockCookie("elena-cv", hash);
    expect(verifyUnlockCookie("elena-cv", hash, cookie)).toBe(true);
    expect(verifyUnlockCookie("other-slug", hash, cookie)).toBe(false);

    const token = generateReviewToken();
    expect(verifyReviewToken(token, token)).toBe(true);
    expect(verifyReviewToken(token, "bad-token")).toBe(false);

    expect(isShareLinkExpired("2020-01-01T00:00:00.000Z")).toBe(true);
    expect(isShareLinkExpired("2099-01-01T00:00:00.000Z")).toBe(false);
    expect(sanitizeReferrerSource("https://www.linkedin.com/feed/", null)).toBe("LinkedIn");
    expect(sanitizeReferrerSource(null, "qr")).toBe("QR Code");

    const resume = makeSampleResume();
    const sanitized = sanitizePublicResumeData({
      metadata: {
        ...resume.metadata,
        sharePrivacy: {
          hideEmail: true,
          hidePhone: true,
          passcodeHash: hash,
          reviewToken: token,
        },
      },
      personal: resume.personal,
      sections: resume.sections,
      coverLetter: { body: "Private letter" },
    });

    expect(sanitized.metadata.sharePrivacy).toBeUndefined();
    expect(sanitized.personal.details.some((d) => d.type === "email")).toBe(false);
    expect(sanitized.personal.details.some((d) => d.type === "phone")).toBe(false);
    expect(sanitized.personal.details.some((d) => d.type === "location")).toBe(true);
  });

  it("generates, parses, and verifies personal Bearer tokens in constant time", () => {
    const userId = "123e4567-e89b-12d3-a456-426614174000";
    const generated = generatePersonalToken(userId);
    const parsed = parsePersonalToken(`Bearer ${generated.token}`);
    expect(parsed?.userId).toBe(userId);
    expect(parsed ? verifyTokenSecret(parsed.secret, generated.hash) : false).toBe(true);
    expect(parsed ? verifyTokenSecret("0".repeat(48), generated.hash) : false).toBe(false);
    expect(parsePersonalToken("Bearer invalid-token")).toBeNull();
  });
});
