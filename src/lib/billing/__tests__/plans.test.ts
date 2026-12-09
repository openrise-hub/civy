import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  computePremiumUntil,
  getGumroadPermalink,
  isPricingTier,
  resolveTierFromGumroadPermalink,
  resolveTierFromPayPalPlanId,
} from "../plans";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

describe("Billing plans & tier mapping", () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_MONTHLY = "P-MONTHLY-123";
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_QUARTERLY = "P-QUARTERLY-456";
    process.env.NEXT_PUBLIC_PAYPAL_PLAN_YEARLY = "P-YEARLY-789";
  });

  afterEach(() => {
    process.env = { ...envBackup };
  });

  it("validates pricing tiers strictly", () => {
    expect(isPricingTier("monthly")).toBe(true);
    expect(isPricingTier("quarterly")).toBe(true);
    expect(isPricingTier("yearly")).toBe(true);
    expect(isPricingTier("lifetime")).toBe(false);
    expect(isPricingTier(null)).toBe(false);
  });

  it("maps exact Gumroad permalinks and rejects spoofed substrings", () => {
    expect(getGumroadPermalink("monthly")).toBe("civy-pro-monthly");
    expect(resolveTierFromGumroadPermalink("civy-pro-monthly")).toBe("monthly");
    expect(resolveTierFromGumroadPermalink("https://example.gumroad.com/l/civy-pro-yearly/")).toBe("yearly");
    expect(resolveTierFromGumroadPermalink("free-yearly-promo")).toBeNull();
    expect(resolveTierFromGumroadPermalink("civy-pro-yearly-fake")).toBeNull();
    expect(resolveTierFromGumroadPermalink("__proto__")).toBeNull();
  });

  it("maps PayPal plan IDs strictly and returns null for unknown IDs", () => {
    expect(resolveTierFromPayPalPlanId("P-MONTHLY-123")).toBe("monthly");
    expect(resolveTierFromPayPalPlanId("P-QUARTERLY-456")).toBe("quarterly");
    expect(resolveTierFromPayPalPlanId("P-YEARLY-789")).toBe("yearly");
    expect(resolveTierFromPayPalPlanId("P-UNKNOWN")).toBeNull();
    expect(resolveTierFromPayPalPlanId(undefined)).toBeNull();
  });

  it("computes premium expiration dates accurately for each tier", () => {
    const base = new Date("2026-01-15T12:00:00.000Z");
    expect(computePremiumUntil("monthly", base).toISOString()).toBe("2026-02-15T12:00:00.000Z");
    expect(computePremiumUntil("quarterly", base).toISOString()).toBe("2026-04-15T12:00:00.000Z");
    expect(computePremiumUntil("yearly", base).toISOString()).toBe("2027-01-15T12:00:00.000Z");
  });

  it("deduplicates webhook event IDs with claimWebhookEvent", async () => {
    const { claimWebhookEvent } = await import("../admin");
    expect(claimWebhookEvent("evt-unique-1")).toBe(true);
    expect(claimWebhookEvent("evt-unique-1")).toBe(false);
    expect(claimWebhookEvent("evt-unique-2")).toBe(true);
  });
});
