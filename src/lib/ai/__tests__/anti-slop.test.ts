import { beforeEach, describe, expect, it, vi } from "vitest";
import { scanResumeForSlop } from "@/lib/ai/anti-slop";
import { getPrompt } from "@/lib/ai/prompts";
import { createEmptyResume } from "@/lib/resumes/defaults";
import type { Resume } from "@/types/resume";

const mockGetUser = vi.fn<() => Promise<{ id: string } | null>>();
const mockCallAndValidate = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockConsumeUserAiCredits = vi.fn<
  (userId: string, routeKey: string) => Promise<{
    allowed: boolean;
    snapshot: {
      used: number;
      limit: number;
      remaining: number;
      isPremium: boolean;
      resetsAt: string;
    };
  }>
>();
const mockRefundUserAiCredits = vi.fn<(userId: string, routeKey: string) => Promise<void>>();

vi.mock("@/lib/auth/actions", () => ({
  getUser: () => mockGetUser(),
}));

vi.mock("@/lib/ai/quota", () => ({
  consumeUserAiCredits: (userId: string, routeKey: string) =>
    mockConsumeUserAiCredits(userId, routeKey),
  refundUserAiCredits: (userId: string, routeKey: string) =>
    mockRefundUserAiCredits(userId, routeKey),
}));

vi.mock("@/lib/ai-client", () => ({
  callAndValidate: (...args: unknown[]) => mockCallAndValidate(...args),
}));

import { POST } from "@/app/api/ai/interrogate/route";

function makeResumeWithDescriptions(descriptions: { id: string; value: string; visible?: boolean }[]): Resume {
  const base = createEmptyResume();
  return {
    ...base,
    sections: [
      {
        id: "sec-exp",
        title: "Experience",
        visible: true,
        content: {
          id: "content-exp",
          layout: "list",
          items: descriptions.map((d) => ({
            id: d.id,
            visible: d.visible ?? true,
            type: "description" as const,
            value: d.value,
          })),
        },
      },
    ],
  };
}

describe("Anti-Slop signal engine and interrogation", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockCallAndValidate.mockReset();
    mockConsumeUserAiCredits.mockReset();
    mockRefundUserAiCredits.mockReset();
    mockConsumeUserAiCredits.mockResolvedValue({
      allowed: true,
      snapshot: {
        used: 2,
        limit: 15,
        remaining: 13,
        isPremium: false,
        resetsAt: "2027-01-01T00:00:00.000Z",
      },
    });
    mockRefundUserAiCredits.mockResolvedValue(undefined);
  });

  it("detects AI cliches, passive duty framing, and vague claims without metrics", () => {
    const resume = makeResumeWithDescriptions([
      {
        id: "item-slop",
        value:
          "Spearheaded dynamic cross-functional synergy across teams and improved performance.",
      },
      {
        id: "item-passive",
        value: "Responsible for maintaining billing APIs and assisted with deployments.",
      },
      {
        id: "item-strong",
        value:
          "Cut p95 checkout latency from 420ms to 110ms across 18M monthly requests by replacing synchronous webhook fan-out with batched queue workers.",
      },
    ]);

    const audit = scanResumeForSlop(resume);
    expect(audit.totalItemCount).toBe(3);
    expect(audit.weakItemCount).toBe(2);
    expect(audit.clicheCount).toBe(1);
    expect(audit.vagueImpactCount).toBe(1);
    expect(audit.passiveDutyCount).toBe(1);
    expect(audit.signalScore).toBeLessThan(80);
    expect(audit.diagnostics[0]?.itemId).toBe("item-slop");
    expect(audit.diagnostics[0]?.reasons).toEqual(
      expect.arrayContaining(["cliche", "vague_impact"]),
    );
  });

  it("scores grounded metric bullets cleanly with zero false positives", () => {
    const resume = makeResumeWithDescriptions([
      {
        id: "item-good-1",
        value:
          "Migrated 42 Node microservices from REST polling to event streams, lowering RDS CPU from 84% to 31% under peak load.",
      },
      {
        id: "item-good-2",
        value:
          "Led incident response across 4 regional clusters, keeping API uptime at 99.98% across $12M quarterly payment volume.",
      },
    ]);

    const audit = scanResumeForSlop(resume);
    expect(audit.weakItemCount).toBe(0);
    expect(audit.diagnostics).toEqual([]);
    expect(audit.signalScore).toBe(100);
  });

  it("flags unanchored percentages lacking baseline or denominator", () => {
    const resume = makeResumeWithDescriptions([
      {
        id: "item-unanchored",
        value: "Increased deployment frequency by 45% using automated pipelines.",
      },
    ]);

    const audit = scanResumeForSlop(resume);
    expect(audit.weakItemCount).toBe(1);
    expect(audit.unanchoredMetricCount).toBe(1);
    expect(audit.diagnostics[0]?.reasons).toContain("unanchored_metric");
  });

  it("registers all interrogation prompts cleanly", () => {
    expect(getPrompt("interrogateBulletsSystem").length).toBeGreaterThan(20);
    expect(getPrompt("interrogateBulletsUser")).toContain("{{bulletsJson}}");
    expect(getPrompt("synthesizeTruthSystem").length).toBeGreaterThan(20);
    expect(getPrompt("synthesizeTruthUser")).toContain("{{answersJson}}");
  });

  it("rejects unauthenticated and invalid requests on POST /api/ai/interrogate", async () => {
    mockGetUser.mockResolvedValueOnce(null);
    const unauthRes = await POST(
      new Request("http://localhost/api/ai/interrogate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    expect(unauthRes.status).toBe(401);

    mockGetUser.mockResolvedValueOnce({ id: "user-1" });
    const badRes = await POST(
      new Request("http://localhost/api/ai/interrogate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "questions", bullets: [] }),
      }),
    );
    expect(badRes.status).toBe(400);
  });

  it("executes questions and synthesize modes on POST /api/ai/interrogate", async () => {
    mockGetUser.mockResolvedValue({ id: "user-2" });

    mockCallAndValidate.mockResolvedValueOnce({
      questions: [
        {
          id: "q1",
          itemId: "item-slop",
          prompt: "What latency before and after did your caching change deliver?",
          targetSignal: "baseline_metric",
          placeholder: "e.g. p95 dropped from 500ms to 95ms",
        },
      ],
    });

    const qRes = await POST(
      new Request("http://localhost/api/ai/interrogate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "questions",
          bullets: [
            {
              itemId: "item-slop",
              sectionId: "sec-exp",
              sectionTitle: "Experience",
              text: "Spearheaded dynamic caching that improved performance across the app.",
            },
          ],
          targetRole: "Staff Backend Engineer",
          locale: "en",
        }),
      }),
    );
    expect(qRes.status).toBe(200);
    const qJson = (await qRes.json()) as { mode: string; questions: { id: string }[] };
    expect(qJson.mode).toBe("questions");
    expect(qJson.questions).toHaveLength(1);

    mockCallAndValidate.mockResolvedValueOnce({
      rewrites: [
        {
          itemId: "item-slop",
          sectionId: "sec-exp",
          before: "Spearheaded dynamic caching that improved performance across the app.",
          after: "Built read-through Redis cache cutting p95 checkout latency from 500ms to 95ms.",
          rationale: "Replaces vague phrasing with verified before/after p95 delta.",
        },
      ],
    });

    const sRes = await POST(
      new Request("http://localhost/api/ai/interrogate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "synthesize",
          bullets: [
            {
              itemId: "item-slop",
              sectionId: "sec-exp",
              sectionTitle: "Experience",
              text: "Spearheaded dynamic caching that improved performance across the app.",
            },
          ],
          answers: [
            {
              questionId: "q1",
              itemId: "item-slop",
              question: "What latency before and after?",
              answer: "p95 dropped from 500ms to 95ms via Redis read-through cache",
            },
          ],
          locale: "en",
        }),
      }),
    );
    expect(sRes.status).toBe(200);
    const sJson = (await sRes.json()) as { mode: string; rewrites: { after: string }[] };
    expect(sJson.mode).toBe("synthesize");
    expect(sJson.rewrites[0]?.after).toContain("500ms to 95ms");
  });
});
