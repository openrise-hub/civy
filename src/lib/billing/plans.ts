export const PRICING_TIERS = ["monthly", "quarterly", "yearly"] as const;
export type PricingTier = (typeof PRICING_TIERS)[number];

export function isPricingTier(value: unknown): value is PricingTier {
  return typeof value === "string" && (PRICING_TIERS as readonly string[]).includes(value);
}

const GUMROAD_PERMALINKS: Record<PricingTier, string> = {
  monthly: "civy-pro-monthly",
  quarterly: "civy-pro-quarterly",
  yearly: "civy-pro-yearly",
};

const PERMALINK_TO_TIER: Record<string, PricingTier> = {
  "civy-pro-monthly": "monthly",
  "civy-pro-quarterly": "quarterly",
  "civy-pro-yearly": "yearly",
};

export function getGumroadPermalink(tier: PricingTier): string {
  return GUMROAD_PERMALINKS[tier];
}

export function resolveTierFromGumroadPermalink(permalink: string): PricingTier | null {
  const normalized = permalink.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  const slug = normalized.includes("/") ? (normalized.split("/").pop() ?? "") : normalized;
  if (Object.hasOwn(PERMALINK_TO_TIER, slug)) {
    return PERMALINK_TO_TIER[slug] ?? null;
  }
  return null;
}

export function getPayPalPlanId(tier: PricingTier): string | null {
  let raw: string | undefined;
  switch (tier) {
    case "monthly":
      raw = process.env.NEXT_PUBLIC_PAYPAL_PLAN_MONTHLY;
      break;
    case "quarterly":
      raw = process.env.NEXT_PUBLIC_PAYPAL_PLAN_QUARTERLY;
      break;
    case "yearly":
      raw = process.env.NEXT_PUBLIC_PAYPAL_PLAN_YEARLY;
      break;
  }
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function resolveTierFromPayPalPlanId(planId: string | undefined): PricingTier | null {
  if (!planId || planId.trim().length === 0) return null;
  for (const tier of PRICING_TIERS) {
    const configured = getPayPalPlanId(tier);
    if (configured && configured === planId) {
      return tier;
    }
  }
  return null;
}

export function computePremiumUntil(tier: PricingTier, from: Date = new Date()): Date {
  const result = new Date(from.getTime());
  switch (tier) {
    case "monthly":
      result.setMonth(result.getMonth() + 1);
      return result;
    case "quarterly":
      result.setMonth(result.getMonth() + 3);
      return result;
    case "yearly":
      result.setFullYear(result.getFullYear() + 1);
      return result;
  }
}
