import { describe, expect, it } from "vitest";
import { createEmptyResume, isShareSlug, normalizeVanitySlug, validateVanitySlug } from "../defaults";
import {
  parseImportedResumeFile,
  parsePlainTextToResume,
  serializeResumeToJson,
  serializeResumeToYaml,
} from "../import-export";
import { isSafeAvatarUrlOrEmpty } from "@/lib/url-safety";

describe("resume import and export", () => {
  it("round-trips Civy resumes cleanly via JSON and YAML", () => {
    const base = createEmptyResume("modern");
    base.title = "Principal Engineer";
    base.personal.fullName = "Clara Lindqvist";
    base.personal.jobTitle = "Staff Frontend Engineer";
    base.sections = [
      {
        id: "sec-1",
        title: "Skills",
        visible: true,
        content: {
          id: "cnt-1",
          layout: "list",
          items: [
            {
              id: "item-1",
              visible: true,
              type: "tags",
              value: { items: ["TypeScript", "Next.js"], display: "pill" },
            },
          ],
        },
      },
    ];

    const jsonText = serializeResumeToJson(base);
    const fromJson = parseImportedResumeFile({ filename: "clara.json", text: jsonText });
    expect(fromJson.ok).toBe(true);
    if (fromJson.ok) {
      expect(fromJson.draft.title).toBe("Principal Engineer");
      expect(fromJson.draft.data.personal.fullName).toBe("Clara Lindqvist");
      expect(fromJson.draft.data.sections).toHaveLength(1);
    }

    const yamlText = serializeResumeToYaml(base);
    const fromYaml = parseImportedResumeFile({ filename: "clara.yaml", text: yamlText });
    expect(fromYaml.ok).toBe(true);
    if (fromYaml.ok) {
      expect(fromYaml.draft.title).toBe("Principal Engineer");
      expect(fromYaml.draft.data.personal.fullName).toBe("Clara Lindqvist");
      expect(fromYaml.draft.data.sections).toHaveLength(1);
    }
  });

  it("imports standard JSON Resume documents", () => {
    const jsonResume = JSON.stringify({
      basics: {
        name: "Alex Rivera",
        label: "Product Designer",
        email: "alex@example.com",
        summary: "Designs clear interfaces for developer tools.",
      },
      work: [
        {
          company: "Northstar Labs",
          position: "Lead Designer",
          startDate: "2022-01",
          highlights: ["Led design system rollout"],
        },
      ],
      skills: [{ name: "Core", keywords: ["Figma", "CSS"] }],
    });

    const parsed = parseImportedResumeFile({ filename: "resume.json", text: jsonResume });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.draft.data.personal.fullName).toBe("Alex Rivera");
      expect(parsed.draft.data.sections.map((s) => s.title)).toEqual(["Summary", "Experience", "Skills"]);
    }
  });

  it("imports declarative Civy YAML documents", () => {
    const declarativeYaml = [
      "cv:",
      "  name: Jordan Patel",
      "  headline: Backend Engineer",
      "  email: jordan@example.com",
      "  sections:",
      "    experience:",
      "      - company: Acme Corp",
      "        position: Senior Engineer",
      "        start_date: 2021-03",
      "        highlights:",
      "          - Reduced p99 latency by 40%",
      "    skills:",
      "      - label: Languages",
      "        details: Go, Rust, SQL",
    ].join("\n");

    const parsed = parseImportedResumeFile({ filename: "jordan.yml", text: declarativeYaml });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.draft.data.personal.fullName).toBe("Jordan Patel");
      expect(parsed.draft.data.sections).toHaveLength(2);
    }
  });

  it("imports structured CSV resumes and plain PDF text", () => {
    const csv = [
      "section,title,subtitle,startDate,endDate,description",
      "Personal,Full Name,Maya Lin,,,",
      "Experience,Engineering Manager,Vercel,2023-01,Present,Led platform reliability team",
      "Skills,Core,,,\"TypeScript, Postgres, Redis\"",
    ].join("\n");

    const fromCsv = parseImportedResumeFile({ filename: "maya.csv", text: csv });
    expect(fromCsv.ok).toBe(true);
    if (fromCsv.ok) {
      expect(fromCsv.draft.data.personal.fullName).toBe("Maya Lin");
      expect(fromCsv.draft.data.sections.map((s) => s.title)).toEqual(["Experience", "Skills"]);
    }

    const pdfText = [
      "Samira Haddad",
      "Data Scientist",
      "samira@example.com | github.com/samira",
      "Experience",
      "Built forecasting pipelines at Orbit Analytics",
      "Skills",
      "Python, PyTorch, SQL",
    ].join("\n");
    const fromPdf = parsePlainTextToResume(pdfText, "samira");
    expect(fromPdf.data.personal.fullName).toBe("Samira Haddad");
    expect(fromPdf.data.sections.map((s) => s.title)).toEqual(["Experience", "Skills"]);
  });

  it("rejects empty or malformed YAML/JSON inputs safely", () => {
    expect(parseImportedResumeFile({ filename: "empty.yaml", text: "   " }).ok).toBe(false);
    expect(parseImportedResumeFile({ filename: "bad.json", text: "{broken" }).ok).toBe(false);
    expect(parseImportedResumeFile({ filename: "unknown.yaml", text: "foo: bar" }).ok).toBe(false);
  });
});

describe("vanity slug and avatar safety validation", () => {
  it("validates and normalizes vanity slugs and blocks reserved names", () => {
    expect(normalizeVanitySlug("  Clara Lindqvist! ")).toBe("clara-lindqvist");
    expect(validateVanitySlug("clara-lindqvist")).toEqual({ ok: true, slug: "clara-lindqvist" });
    expect(isShareSlug("clara-lindqvist")).toBe(true);
    expect(validateVanitySlug("dashboard").ok).toBe(false);
    expect(validateVanitySlug("ab").ok).toBe(false);
  });

  it("allows safe raster data URLs and rejects SVG/javascript URLs for avatars", () => {
    expect(isSafeAvatarUrlOrEmpty("data:image/jpeg;base64,/9j/4AAQSkZJRg==")).toBe(true);
    expect(isSafeAvatarUrlOrEmpty("https://cdn.example.com/avatar.jpg")).toBe(true);
    expect(isSafeAvatarUrlOrEmpty("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isSafeAvatarUrlOrEmpty("javascript:alert(1)")).toBe(false);
  });
});
