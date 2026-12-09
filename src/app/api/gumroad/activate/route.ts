import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import {
  getProductId,
  isActiveGumroadPurchase,
  verifyLicense,
} from "@/lib/gumroad";
import {
  activateUserPremium,
  findSubscriptionOwner,
} from "@/lib/billing/admin";
import {
  getGumroadPermalink,
  resolveTierFromGumroadPermalink,
  type PricingTier,
} from "@/lib/billing/plans";

function redirectTo(requestUrl: string, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, requestUrl));
}

function parseActivationParams(
  requestUrl: string,
  userId: string,
): { ok: true; licenseKey: string; tier: PricingTier } | { ok: false; errorPath: string } {
  const { searchParams } = new URL(requestUrl);
  const licenseKey = searchParams.get("license_key")?.trim();
  const permalink = searchParams.get("permalink")?.trim();
  const requestedUserId = searchParams.get("user_id")?.trim();

  if (requestedUserId && requestedUserId !== userId) {
    return { ok: false, errorPath: "/upgrade?error=unauthorized" };
  }
  if (!licenseKey || !permalink) {
    return { ok: false, errorPath: "/upgrade?error=missing_params" };
  }
  const tier = resolveTierFromGumroadPermalink(permalink);
  if (!tier) {
    return { ok: false, errorPath: "/upgrade?error=invalid_product" };
  }
  return { ok: true, licenseKey, tier };
}

async function verifyAndClaimLicense(
  userId: string,
  licenseKey: string,
  tier: PricingTier,
): Promise<{ ok: true; subscriptionId: string } | { ok: false; errorPath: string }> {
  const productId = await getProductId(getGumroadPermalink(tier));
  if (!productId) {
    return { ok: false, errorPath: "/upgrade?error=product_not_found" };
  }

  const verification = await verifyLicense(productId, licenseKey);
  if (!verification.success || !isActiveGumroadPurchase(verification.purchase)) {
    return { ok: false, errorPath: "/upgrade?error=license_invalid" };
  }

  const subscriptionId = verification.purchase.subscription_id ?? "";
  if (subscriptionId) {
    const existingOwner = await findSubscriptionOwner(subscriptionId);
    if (existingOwner && existingOwner !== userId) {
      return { ok: false, errorPath: "/upgrade?error=license_in_use" };
    }
  }

  return { ok: true, subscriptionId };
}

export async function GET(request: Request): Promise<NextResponse> {
  const auth = await getAuthContext();
  if (!auth.ok) {
    return redirectTo(request.url, "/login?error=auth_required");
  }

  const parsed = parseActivationParams(request.url, auth.user.id);
  if (!parsed.ok) {
    return redirectTo(request.url, parsed.errorPath);
  }

  const verified = await verifyAndClaimLicense(auth.user.id, parsed.licenseKey, parsed.tier);
  if (!verified.ok) {
    return redirectTo(request.url, verified.errorPath);
  }

  const result = await activateUserPremium(auth.user.id, verified.subscriptionId, parsed.tier);
  if (!result.ok) {
    return redirectTo(request.url, "/upgrade?error=activation_failed");
  }

  return redirectTo(request.url, "/dashboard/settings?premium=activated");
}
