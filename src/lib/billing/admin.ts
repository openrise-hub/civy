import "server-only";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { computePremiumUntil, type PricingTier } from "./plans";

export type BillingMutationResult =
  | { ok: true }
  | { ok: false; error: string };

const processedEvents = new Map<string, number>();
const EVENT_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PROCESSED_EVENTS = 10_000;

export function claimWebhookEvent(eventKey: string, now: number = Date.now()): boolean {
  if (processedEvents.size >= MAX_PROCESSED_EVENTS) {
    for (const [key, timestamp] of processedEvents) {
      if (now - timestamp > EVENT_TTL_MS) {
        processedEvents.delete(key);
      }
    }
  }

  const existing = processedEvents.get(eventKey);
  if (existing !== undefined && now - existing <= EVENT_TTL_MS) {
    return false;
  }

  processedEvents.set(eventKey, now);
  return true;
}

export function resetProcessedWebhookEvents(): void {
  processedEvents.clear();
}

export async function findSubscriptionOwner(subscriptionId: string): Promise<string | null> {
  if (!subscriptionId) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("paypal_subscription_id", subscriptionId)
    .maybeSingle();

  if (error || !data || typeof data.id !== "string") {
    return null;
  }

  return data.id;
}

export async function findProfileIdByEmail(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", normalized)
    .maybeSingle();

  if (error || !data || typeof data.id !== "string") {
    return null;
  }

  return data.id;
}

export async function activateUserPremium(
  userId: string,
  subscriptionId: string,
  tier: PricingTier,
): Promise<BillingMutationResult> {
  const supabase = createAdminClient();
  const premiumUntil = computePremiumUntil(tier);

  const { error } = await supabase.from("profiles").upsert({
    id: userId,
    is_premium: true,
    premium_tier: tier,
    premium_until: premiumUntil.toISOString(),
    paypal_subscription_id: subscriptionId,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Error updating premium status:", error);
    return { ok: false, error: "Failed to update subscription status" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function revokeUserPremium(userId: string): Promise<BillingMutationResult> {
  const supabase = createAdminClient();

  const { error } = await supabase
    .from("profiles")
    .update({
      is_premium: false,
      premium_tier: null,
      paypal_subscription_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) {
    console.error("Error canceling premium:", error);
    return { ok: false, error: "Failed to cancel subscription status" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
