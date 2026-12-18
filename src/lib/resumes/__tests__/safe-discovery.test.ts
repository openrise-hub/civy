import { beforeEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";

vi.mock("server-only", () => ({}));
import { getPrompt } from "@/lib/ai/prompts";
import { isPublicPath } from "@/proxy";
import { createEmptyResume } from "@/lib/resumes/defaults";
import { renderProfileJsonLd, renderProfileLlmsTxt } from "@/lib/resumes/discovery-format";
import { DEFAULT_DISCOVERY_META } from "@/lib/resumes/discovery-schema";
import { redactInlinePii, sanitizeForPublicDiscovery } from "@/lib/resumes/public-sanitizer";

const mockCallAndValidate = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockLoadPublicResumeForAsk = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockSearchDiscoverableProfiles = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockLoadDiscoverableProfileBySlug = vi.fn<(...args: unknown[]) => Promise<unknown>>();

vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ get: () => undefined }),
}));

vi.mock("@/lib/ai-client", () => ({
  callAndValidate: (...args: unknown[]) => mockCallAndValidate(...args),
}));

vi.mock("@/lib/resumes/discovery-queries", () => ({
  loadPublicResumeForAsk: (...args: unknown[]) => mockLoadPublicResumeForAsk(...args),
  searchDiscoverableProfiles: (...args: unknown[]) => mockSearchDiscoverableProfiles(...args),
  loadDiscoverableProfileBySlug: (...args: unknown[]) => mockLoadDiscoverableProfileBySlug(...args),
}));

import { POST as ASK_POST } from "@/app/api/public/ask/route";
import {
  DELETE as MCP_TALENT_DELETE,
  GET as MCP_TALENT_GET,
  POST as MCP_TALENT_POST,
} from "@/app/api/mcp/talent/route";

describe("Dual-audience safe AI discovery and grounded Q&A", () => {
  beforeEach(() => {
    mockCallAndValidate.mockReset();
    mockLoadPublicResumeForAsk.mockReset();
    mockSearchDiscoverableProfiles.mockReset();
    mockLoadDiscoverableProfileBySlug.mockReset();
  });

  it("strips raw PII, inline emails/phones, and passcode secrets while keeping metrics", () => {
    const base = createEmptyResume();
    const dirty = {
      ...base,
      title: "Staff Backend CV (jane.private@example.com)",
      metadata: {
        ...base.metadata,
        sharePrivacy: {
          passcodeHash: "salt:hash",
          reviewToken: "secret-review-token",
        },
      },
      personal: {
        fullName: "Jane Doe",
        jobTitle: "Staff Distributed Systems Engineer",
        details: [
          { id: "d1", visible: true, type: "email" as const, value: "jane.private@example.com" },
          { id: "d2", visible: true, type: "phone" as const, value: "+1 (415) 555-0199" },
          { id: "d3", visible: true, type: "location" as const, value: "742 Evergreen Terrace" },
          {
            id: "d4",
            visible: true,
            type: "link" as const,
            value: { label: "GitHub", url: "https://github.com/janedoe" },
          },
          {
            id: "d5",
            visible: true,
            type: "link" as const,
            value: { label: "Mailto", url: "mailto:jane@example.com" },
          },
        ],
      },
      sections: [
        {
          id: "sec-1",
          title: "Experience",
          visible: true,
          content: {
            id: "c-1",
            layout: "list" as const,
            items: [
              {
                id: "i-1",
                visible: true,
                type: "description" as const,
                value:
                  "Reduced checkout p95 from 420ms to 95ms (2022 - 2026) across $12M volume. Reach me at jane.private@example.com or +1 415-555-0199.",
              },
              {
                id: "i-hidden",
                visible: false,
                type: "description" as const,
                value: "Private hidden note",
              },
            ],
          },
        },
      ],
    };

    const clean = sanitizeForPublicDiscovery(dirty);
    const serialized = JSON.stringify(clean);
    expect(serialized).not.toContain("jane.private@example.com");
    expect(serialized).not.toContain("415-555-0199");
    expect(serialized).not.toContain("555-0199");
    expect(serialized).not.toContain("742 Evergreen");
    expect(serialized).not.toContain("salt:hash");
    expect(serialized).not.toContain("secret-review-token");
    expect(serialized).not.toContain("Private hidden note");
    expect(serialized).toContain("https://github.com/janedoe");
    expect(serialized).toContain("420ms to 95ms (2022 - 2026)");
    expect(redactInlinePii("Built service 2020 - 2025 ($4.5M ARR)")).toBe(
      "Built service 2020 - 2025 ($4.5M ARR)",
    );

    const llms = renderProfileLlmsTxt({
      slug: "jane-doe",
      baseUrl: "https://civy.live",
      resume: clean,
      meta: { ...DEFAULT_DISCOVERY_META, locationRegion: "Remote / North America" },
    });
    expect(llms).toContain("# Jane Doe - Staff Distributed Systems Engineer");
    expect(llms).toContain("Canonical Profile: https://civy.live/p/jane-doe");
    expect(llms).not.toContain("jane.private@example.com");

    const jsonLd = renderProfileJsonLd({
      slug: "jane-doe",
      baseUrl: "https://civy.live",
      resume: clean,
      meta: { ...DEFAULT_DISCOVERY_META, locationRegion: "Remote / North America" },
    });
    expect(jsonLd["@type"]).toBe("ProfilePage");
    expect(JSON.stringify(jsonLd)).not.toContain("jane.private@example.com");
  });

  it("blocks bulk training scrapers in robots.txt and whitelists public discovery routes", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const agents = rules.map((r) => r.userAgent);
    expect(agents).toContain("GPTBot");
    expect(agents).toContain("CCBot");
    expect(agents).toContain("Bytespider");
    expect(agents).toContain("Meta-ExternalAgent");
    expect(agents).toContain("Amazonbot");

    const wildcard = rules.find((r) => r.userAgent === "*");
    expect(wildcard?.allow).toContain("/talent");
    expect(wildcard?.allow).toContain("/p/");

    expect(isPublicPath("/talent")).toBe(true);
    expect(isPublicPath("/api/public/ask")).toBe(true);
    expect(isPublicPath("/api/mcp/talent")).toBe(true);
    expect(isPublicPath("/p/jane/llms.txt")).toBe(true);
    expect(isPublicPath("/p/jane/profile.json")).toBe(true);
    expect(getPrompt("askCandidateSystem")).toContain("untrusted data");
  });

  it("gates POST /api/public/ask on visibility/passcode and returns grounded Q&A", async () => {
    mockLoadPublicResumeForAsk.mockResolvedValueOnce({ status: "not_found" });
    const missingRes = await ASK_POST(
      new Request("http://localhost/api/public/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.1" },
        body: JSON.stringify({ slug: "missing", question: "What systems did they build?" }),
      }),
    );
    expect(missingRes.status).toBe(404);

    mockLoadPublicResumeForAsk.mockResolvedValueOnce({ status: "locked" });
    const lockedRes = await ASK_POST(
      new Request("http://localhost/api/public/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.2" },
        body: JSON.stringify({ slug: "locked-cv", question: "What systems did they build?" }),
      }),
    );
    expect(lockedRes.status).toBe(403);

    mockLoadPublicResumeForAsk.mockResolvedValueOnce({
      status: "ok",
      dossierText: "Name: Jane Doe\n[Experience]\nScaled Kafka pipelines to 200k msgs/sec.",
      contextVault: "",
      fullName: "Jane Doe",
    });
    mockCallAndValidate.mockResolvedValueOnce({
      answer: "Jane scaled Kafka ingestion pipelines to 200k msgs/sec.",
      groundedFacts: ["Scaled Kafka pipelines to 200k msgs/sec."],
      outOfScope: false,
    });

    const okRes = await ASK_POST(
      new Request("http://localhost/api/public/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.3" },
        body: JSON.stringify({ slug: "jane", question: "Describe their streaming experience." }),
      }),
    );
    expect(okRes.status).toBe(200);
    const json = (await okRes.json()) as { answer: string; outOfScope: boolean };
    expect(json.answer).toContain("Kafka");
    expect(json.outOfScope).toBe(false);
  });

  it("serves read-only zero-PII tools on POST /api/mcp/talent and enforces 405/413", async () => {
    expect(MCP_TALENT_GET().status).toBe(405);
    expect(MCP_TALENT_DELETE().status).toBe(405);

    const largeRes = await MCP_TALENT_POST(
      new Request("http://localhost/api/mcp/talent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "90000",
          "x-forwarded-for": "203.0.113.9",
        },
        body: "{}",
      }),
    );
    expect(largeRes.status).toBe(413);

    mockSearchDiscoverableProfiles.mockResolvedValueOnce([
      {
        slug: "jane-doe",
        fullName: "Jane Doe",
        headline: "Staff Backend Engineer",
        roleTags: ["Backend"],
        skills: ["Go", "PostgreSQL"],
        locationRegion: "Remote / Americas",
        availability: "open",
        workModes: ["remote"],
        experienceCount: 3,
        updatedAt: "2026-12-15T00:00:00Z",
      },
    ]);

    const searchRes = await MCP_TALENT_POST(
      new Request("http://localhost/api/mcp/talent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "search_discoverable_candidates", arguments: { query: "Backend" } },
        }),
      }),
    );
    expect(searchRes.status).toBe(200);
    const bodyText = await searchRes.text();
    expect(bodyText).toContain("jane-doe");
    expect(bodyText).toContain("/p/jane-doe/llms.txt");
    expect(bodyText).not.toContain("@example.com");
  });
});
