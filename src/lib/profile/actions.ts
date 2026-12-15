"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { getPayPalPlanId, type PricingTier } from "@/lib/billing/plans";
import { revokeUserPremium } from "@/lib/billing/admin";
import { isSupportedLocale } from "@/lib/locales";
import { PRICE_MONTHLY, PRICE_QUARTERLY, PRICE_YEARLY } from "@/constants/pricing";
import {
  cancelPayPalSubscription,
  getPayPalPlanDetails,
  revisePayPalSubscription,
} from "@/lib/paypal";

export interface Profile {
  id: string;
  is_premium: boolean;
  premium_tier: PricingTier | null;
  premium_until: string | null;
  paypal_subscription_id: string | null;
  locale: string;
  theme: string;
}

const VALID_THEMES = new Set(["light", "dark", "system"]);

const PROFILE_COLUMNS =
  "id, is_premium, premium_tier, premium_until, paypal_subscription_id, locale, theme";

export async function getProfile(): Promise<Profile | null> {
  const auth = await getAuthContext();
  if (!auth.ok) return null;

  const { data, error } = await auth.supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", auth.user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return {
        id: auth.user.id,
        is_premium: false,
        premium_tier: null,
        premium_until: null,
        paypal_subscription_id: null,
        locale: "en",
        theme: "system",
      };
    }
    console.error("Error fetching profile:", error);
    return null;
  }

  return data;
}

export async function updateDisplayName(name: string): Promise<{ error?: string }> {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100) {
    return { error: "Display name must be between 1 and 100 characters" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.auth.updateUser({
    data: { display_name: trimmed },
  });

  if (error) {
    console.error("Failed to update display name:", error.message);
    return { error: "Could not update display name. Please try again." };
  }

  revalidatePath("/", "layout");
  return {};
}

export async function cancelSubscription(): Promise<{ error?: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const profile = await getProfile();
  if (!profile?.paypal_subscription_id) {
    return { error: "No active subscription found" };
  }

  const paypalResult = await cancelPayPalSubscription(profile.paypal_subscription_id);
  if (!paypalResult.ok) {
    return { error: paypalResult.error };
  }

  const dbResult = await revokeUserPremium(auth.user.id);
  if (!dbResult.ok) {
    return { error: dbResult.error };
  }

  return {};
}

export async function changeSubscriptionTier(
  newTier: PricingTier,
): Promise<{ approvalUrl?: string; error?: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const profile = await getProfile();
  if (!profile?.paypal_subscription_id) {
    return { error: "No active subscription found" };
  }

  const newPlanId = getPayPalPlanId(newTier);
  if (!newPlanId) {
    return { error: "Invalid plan tier" };
  }

  const result = await revisePayPalSubscription(profile.paypal_subscription_id, newPlanId);
  if (!result.ok) {
    return { error: result.error };
  }

  return result.approvalUrl ? { approvalUrl: result.approvalUrl } : {};
}

export async function updatePreferences(updates: {
  locale?: string;
  theme?: string;
}): Promise<{ error?: string }> {
  const sanitized: { locale?: string; theme?: string } = {};

  if (updates.locale !== undefined) {
    if (!isSupportedLocale(updates.locale)) {
      return { error: "Invalid locale" };
    }
    sanitized.locale = updates.locale;
  }

  if (updates.theme !== undefined) {
    if (!VALID_THEMES.has(updates.theme)) {
      return { error: "Invalid theme" };
    }
    sanitized.theme = updates.theme;
  }

  if (!sanitized.locale && !sanitized.theme) {
    return {};
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase
    .from("profiles")
    .update({
      ...sanitized,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.user.id);

  if (error) {
    console.error("Error updating preferences:", error);
    return { error: "Failed to update preferences" };
  }

  revalidatePath("/", "layout");
  return {};
}

async function fetchTierPrice(tier: PricingTier, fallback: string): Promise<string> {
  const planId = getPayPalPlanId(tier);
  if (!planId) return fallback;
  const details = await getPayPalPlanDetails(planId);
  return details?.value ?? fallback;
}

export async function getPricingPlans(): Promise<Record<PricingTier, string>> {
  const fallback: Record<PricingTier, string> = {
    monthly: PRICE_MONTHLY,
    quarterly: PRICE_QUARTERLY,
    yearly: PRICE_YEARLY,
  };

  try {
    const [monthly, quarterly, yearly] = await Promise.all([
      fetchTierPrice("monthly", fallback.monthly),
      fetchTierPrice("quarterly", fallback.quarterly),
      fetchTierPrice("yearly", fallback.yearly),
    ]);
    return { monthly, quarterly, yearly };
  } catch (error) {
    console.error("Error fetching pricing plans:", error);
    return fallback;
  }
}
