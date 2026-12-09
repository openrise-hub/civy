import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type * as GumroadModule from "@/lib/gumroad";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const mockGetUser = vi.fn<() => Promise<{ data: { user: { id: string; email?: string } | null } }>>();
const mockExchangeCodeForSession = vi.fn<() => Promise<{ error: { message: string } | null }>>();
const mockSupabaseFrom = vi.fn();
const mockAdminFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() =>
    Promise.resolve({
      auth: {
        getUser: mockGetUser,
        exchangeCodeForSession: mockExchangeCodeForSession,
      },
      from: mockSupabaseFrom,
    }),
  ),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: mockAdminFrom,
  })),
}));

const mockGetPayPalSubscriptionDetails = vi.fn<(...args: unknown[]) => Promise<unknown>>();
const mockVerifyWebhookSignature = vi.fn<(...args: unknown[]) => Promise<boolean>>();
vi.mock("@/lib/paypal", () => ({
  getPayPalSubscriptionDetails: (...args: unknown[]) => mockGetPayPalSubscriptionDetails(...args),
  verifyWebhookSignature: (...args: unknown[]) => mockVerifyWebhookSignature(...args),
}));

const mockGetProductId = vi.fn<(...args: unknown[]) => Promise<string | null>>();
const mockVerifyLicense = vi.fn<(...args: unknown[]) => Promise<GumroadModule.VerifyLicenseResult>>();
vi.mock("@/lib/gumroad", async (importOriginal) => {
  const actual = await importOriginal<typeof GumroadModule>();
  return {
    ...actual,
    getProductId: (...args: unknown[]) => mockGetProductId(...args),
    verifyLicense: (...args: unknown[]) => mockVerifyLicense(...args),
  };
});

const mockAnalyzeATS = vi.fn<(...args: unknown[]) => Promise<unknown>>();
vi.mock("@/lib/ai", () => ({
  analyzeATS: (...args: unknown[]) => mockAnalyzeATS(...args),
}));

describe("Trust-boundary security regressions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_MONTHLY = "P-MONTHLY";
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_QUARTERLY = "P-QUARTERLY";
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_YEARLY = "P-YEARLY";
    process.env.GUMROAD_ACCESS_TOKEN = "test-gumroad-secret";
  });

  it("blocks privilege escalation: profile server actions must not export admin premium mutators", async () => {
    const profileActions = await import("@/lib/profile/actions");
    expect("updatePremiumStatus" in profileActions).toBe(false);
    expect("cancelPremium" in profileActions).toBe(false);
  });

  it("rejects PayPal activation when subscription belongs to another user (custom_id mismatch)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-attacker" } } });
    mockGetPayPalSubscriptionDetails.mockResolvedValue({
      id: "I-SUB123",
      status: "ACTIVE",
      plan_id: "P-YEARLY",
      custom_id: "user-victim",
    });

    const { POST } = await import("@/app/api/paypal/activate/route");
    const req = new NextRequest("http://localhost:3000/api/paypal/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId: "I-SUB123", tier: "yearly" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("rejects PayPal activation with invalid JSON payload as 400 instead of 500", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });

    const { POST } = await import("@/app/api/paypal/activate/route");
    const req = new NextRequest("http://localhost:3000/api/paypal/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects PayPal webhook activation with unrecognized plan_id instead of defaulting to monthly", async () => {
    mockVerifyWebhookSignature.mockResolvedValue(true);

    const { POST } = await import("@/app/api/webhooks/paypal/route");
    const req = new NextRequest("http://localhost:3000/api/webhooks/paypal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "WH-UNKNOWN-PLAN-1",
        event_type: "BILLING.SUBSCRIPTION.ACTIVATED",
        resource: {
          id: "I-SUB-UNKNOWN",
          plan_id: "P-UNKNOWN-PLAN",
          custom_id: "user-1",
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects Gumroad activation when unauthenticated or targeting a different user_id", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const { GET } = await import("@/app/api/gumroad/activate/route");
    const req = new Request(
      "http://localhost:3000/api/gumroad/activate?license_key=KEY123&permalink=civy-pro-yearly&user_id=victim-user",
    );

    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
    expect(mockVerifyLicense).not.toHaveBeenCalled();
  });

  it("rejects Gumroad activation with spoofed permalink containing tier substring", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1", email: "u@example.com" } } });

    const { GET } = await import("@/app/api/gumroad/activate/route");
    const req = new Request(
      "http://localhost:3000/api/gumroad/activate?license_key=KEY123&permalink=free-monthly-spoof",
    );

    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("error=invalid_product");
    expect(mockGetProductId).not.toHaveBeenCalled();
  });

  it("rejects Gumroad activation for refunded purchases", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1", email: "u@example.com" } } });
    mockGetProductId.mockResolvedValue("prod-1");
    mockVerifyLicense.mockResolvedValue({
      success: true,
      purchase: {
        email: "u@example.com",
        refunded: true,
        subscription_id: "sub-1",
      },
    });

    const { GET } = await import("@/app/api/gumroad/activate/route");
    const req = new Request(
      "http://localhost:3000/api/gumroad/activate?license_key=KEY123&permalink=civy-pro-monthly",
    );

    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("error=license_invalid");
  });

  it("enforces exact Gumroad permalink allowlist and ignores invalid webhooks", async () => {
    const payload = JSON.stringify({
      resource_name: "sale",
      email: "user@example.com",
      permalink: "not-a-valid-monthly-product",
      subscription_id: "sub-fake",
    });
    const sig = crypto
      .createHmac("sha256", "test-gumroad-secret")
      .update(payload)
      .digest("hex");

    const { POST } = await import("@/app/api/webhooks/gumroad/route");
    const req = new Request("http://localhost:3000/api/webhooks/gumroad", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Gumroad-Signature": sig,
      },
      body: payload,
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockAdminFrom).not.toHaveBeenCalled();
  });

  it("prevents open redirect in auth callback route", async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });

    const { GET } = await import("@/app/(auth)/callback/route");
    const req = new Request("http://localhost:3000/callback?code=abc&next=https://evil.example/phish");

    const res = await GET(req);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("rejects oversized AI payload and invalid JSON with 400/413 instead of 500", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-ai-1" } } });

    const { POST } = await import("@/app/api/ai/ats-analysis/route");
    const badJsonReq = new Request("http://localhost:3000/api/ai/ats-analysis", {
      method: "POST",
      body: "{invalid",
    });
    const badJsonRes = await POST(badJsonReq);
    expect(badJsonRes.status).toBe(400);

    const hugeReq = new Request("http://localhost:3000/api/ai/ats-analysis", {
      method: "POST",
      body: JSON.stringify({ resumeText: "a".repeat(40_000) }),
    });
    const hugeRes = await POST(hugeReq);
    expect(hugeRes.status).toBe(400);
    expect(mockAnalyzeATS).not.toHaveBeenCalled();
  });

  it("strips hidden sections and hidden contact items from public resumes", async () => {
    mockSupabaseFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: {
          id: "res-1",
          title: "Public CV",
          data: {
            metadata: {
              template: "modern",
              showFooter: false,
              showTopNote: false,
              typography: { fontFamily: "inter", fontSize: "md" },
              colors: { background: "#fff", text: "#000", accents: [] },
            },
            personal: {
              fullName: "Jane Doe",
              details: [
                { id: "d1", type: "email", visible: true, value: "public@example.com" },
                { id: "d2", type: "phone", visible: false, value: "+1-555-SECRET" },
              ],
            },
            sections: [
              {
                id: "s1",
                title: "Visible Section",
                visible: true,
                content: {
                  id: "c1",
                  layout: "list",
                  items: [
                    { id: "i1", type: "heading", visible: true, value: "Engineer" },
                    { id: "i2", type: "description", visible: false, value: "Private note" },
                  ],
                },
              },
              {
                id: "s2",
                title: "Hidden Draft Section",
                visible: false,
                content: {
                  id: "c2",
                  layout: "list",
                  items: [{ id: "i3", type: "description", visible: true, value: "Secret" }],
                },
              },
            ],
          },
        },
        error: null,
      }),
    });

    const { getPublicResume } = await import("@/lib/resumes/actions");
    const result = await getPublicResume("abc12345");
    expect(result).not.toBeNull();
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("+1-555-SECRET");
    expect(serialized).not.toContain("Private note");
    expect(serialized).not.toContain("Hidden Draft Section");
  });

  it("rejects javascript: URLs in resume link items", async () => {
    const { resumeDataSchema } = await import("@/lib/resumes/resume-schema");
    const parsed = resumeDataSchema.safeParse({
      metadata: {
        template: "modern",
        typography: { fontFamily: "inter", fontSize: "md" },
        colors: { background: "#ffffff", text: "#000000", accents: [] },
      },
      personal: {
        fullName: "Jane Doe",
        details: [
          {
            id: "link-1",
            visible: true,
            type: "link",
            value: { label: "Click", url: "javascript:alert(1)" },
          },
        ],
      },
      sections: [],
    });
    expect(parsed.success).toBe(false);
  });
});
