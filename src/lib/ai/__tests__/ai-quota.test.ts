import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AI_QUOTA_LIMITS, resolveAiActionCost } from "@/constants/limits";

vi.mock("server-only", () => ({}));

const mockGetUser = vi.fn<() => Promise<{ id: string } | null>>();
const mockIsCommunityEdition = vi.fn<() => boolean>();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn<(...args: unknown[]) => Promise<{ data: unknown; error: unknown }>>();

vi.mock("@/lib/auth/actions", () => ({
  getUser: () => mockGetUser(),
}));

vi.mock("@/lib/edition", () => ({
  isCommunityEdition: () => mockIsCommunityEdition(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
  }),
}));

import {
  consumeUserAiCredits,
  getCurrentPeriodYm,
  getNextPeriodResetIso,
  getUserAiQuotaSnapshot,
} from "@/lib/ai/quota";
import { handleAiRoute } from "@/lib/api/route-helpers";
import { GET as QUOTA_GET } from "@/app/api/ai/quota/route";

describe("Persistent AI credit quotas", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockIsCommunityEdition.mockReset();
    mockAdminFrom.mockReset();
    mockAdminRpc.mockReset();
    mockIsCommunityEdition.mockReturnValue(false);
  });

  it("computes action weights, UTC period keys, and UTC reset timestamps deterministically", () => {
    expect(resolveAiActionCost("improve-text")).toBe(1);
    expect(resolveAiActionCost("improve-section")).toBe(2);
    expect(resolveAiActionCost("ats-analysis")).toBe(3);
    expect(resolveAiActionCost("compile-cv")).toBe(3);
    expect(resolveAiActionCost("unknown-route")).toBe(1);

    const sampleDate = new Date("2026-12-16T23:45:00Z");
    expect(getCurrentPeriodYm(sampleDate)).toBe("2026-12");
    expect(getNextPeriodResetIso(sampleDate)).toBe("2027-01-01T00:00:00.000Z");
  });

  it("bypasses quota consumption in Community Edition", async () => {
    mockIsCommunityEdition.mockReturnValue(true);
    const res = await consumeUserAiCredits("user-1", "ats-analysis");
    expect(res.allowed).toBe(true);
    expect(res.snapshot.unlimited).toBe(true);
    expect(mockAdminRpc).not.toHaveBeenCalled();

    const snap = await getUserAiQuotaSnapshot("user-1");
    expect(snap.unlimited).toBe(true);
  });

  it("returns 402 aiQuotaExceeded without calling execute when credits are exhausted", async () => {
    mockGetUser.mockResolvedValueOnce({ id: "user-free" });
    mockAdminFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { is_premium: false } }),
    });
    mockAdminRpc.mockResolvedValueOnce({
      data: [{ allowed: false, credits_used: AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS }],
      error: null,
    });

    const execute = vi.fn<() => Promise<{ ok: boolean } | null>>();
    const res = await handleAiRoute({
      request: new Request("http://localhost/api/ai/ats-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "hello" }),
      }),
      routeKey: "ats-analysis",
      schema: z.object({ text: z.string() }),
      errorCode: "aiErrorAtsAnalysis",
      execute,
    });

    expect(res.status).toBe(402);
    expect(execute).not.toHaveBeenCalled();
    const json = (await res.json()) as { error: string; used: number; limit: number; isPremium: boolean };
    expect(json.error).toBe("aiQuotaExceeded");
    expect(json.used).toBe(AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS);
    expect(json.limit).toBe(AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS);
    expect(json.isPremium).toBe(false);
  });

  it("refunds consumed credits when execute returns null and emits remaining headers on success", async () => {
    mockAdminFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { is_premium: true } }),
    });

    mockGetUser.mockResolvedValueOnce({ id: "user-pro-1" });
    mockAdminRpc
      .mockResolvedValueOnce({ data: [{ allowed: true, credits_used: 3 }], error: null })
      .mockResolvedValueOnce({ data: null, error: null });

    const failRes = await handleAiRoute({
      request: new Request("http://localhost/api/ai/ats-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "hello" }),
      }),
      routeKey: "ats-analysis",
      schema: z.object({ text: z.string() }),
      errorCode: "aiErrorAtsAnalysis",
      execute: () => Promise.resolve(null),
    });

    expect(failRes.status).toBe(500);
    expect(mockAdminRpc).toHaveBeenCalledWith("refund_ai_credits", {
      p_user_id: "user-pro-1",
      p_period_ym: getCurrentPeriodYm(),
      p_cost: 3,
    });

    mockGetUser.mockResolvedValueOnce({ id: "user-pro-2" });
    mockAdminRpc.mockResolvedValueOnce({ data: [{ allowed: true, credits_used: 10 }], error: null });

    const okRes = await handleAiRoute({
      request: new Request("http://localhost/api/ai/improve-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "hello" }),
      }),
      routeKey: "improve-text",
      schema: z.object({ text: z.string() }),
      errorCode: "aiErrorImproveText",
      execute: () => Promise.resolve({ text: "refined" }),
    });

    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("X-AI-Credits-Limit")).toBe(String(AI_QUOTA_LIMITS.PRO_MONTHLY_CREDITS));
    expect(okRes.headers.get("X-AI-Credits-Remaining")).toBe(
      String(AI_QUOTA_LIMITS.PRO_MONTHLY_CREDITS - 10),
    );
  });

  it("enforces auth and returns monthly quota snapshot on GET /api/ai/quota", async () => {
    mockGetUser.mockResolvedValueOnce(null);
    const unauth = await QUOTA_GET();
    expect(unauth.status).toBe(401);

    mockGetUser.mockResolvedValueOnce({ id: "user-snap" });
    mockAdminFrom.mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: table === "profiles" ? { is_premium: false } : { credits_used: 6 },
      }),
    }));

    const ok = await QUOTA_GET();
    expect(ok.status).toBe(200);
    const body = (await ok.json()) as { used: number; limit: number; remaining: number };
    expect(body.used).toBe(6);
    expect(body.limit).toBe(AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS);
    expect(body.remaining).toBe(AI_QUOTA_LIMITS.FREE_MONTHLY_CREDITS - 6);
  });
});
