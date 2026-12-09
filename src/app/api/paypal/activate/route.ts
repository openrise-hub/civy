import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/api/route-helpers";
import { activateUserPremium, findSubscriptionOwner } from "@/lib/billing/admin";
import { getPayPalPlanId, PRICING_TIERS } from "@/lib/billing/plans";
import { getPayPalSubscriptionDetails } from "@/lib/paypal";

const activatePayPalSchema = z.object({
  subscriptionId: z.string().trim().min(4).max(128),
  tier: z.enum(PRICING_TIERS),
});

async function verifyPayPalSubscriptionOwnership(
  subscriptionId: string,
  expectedPlanId: string,
  userId: string,
): Promise<NextResponse | null> {
  const subscription = await getPayPalSubscriptionDetails(subscriptionId);
  if (!subscription) {
    return NextResponse.json(
      { error: "Could not verify subscription with PayPal" },
      { status: 400 },
    );
  }
  if (subscription.status !== "ACTIVE") {
    return NextResponse.json({ error: "Subscription is not active" }, { status: 400 });
  }
  if (subscription.plan_id !== expectedPlanId) {
    return NextResponse.json({ error: "Plan mismatch. Please try again." }, { status: 400 });
  }
  if (subscription.custom_id && subscription.custom_id !== userId) {
    return NextResponse.json(
      { error: "Subscription does not belong to this user" },
      { status: 403 },
    );
  }

  const existingOwner = await findSubscriptionOwner(subscriptionId);
  if (existingOwner && existingOwner !== userId) {
    return NextResponse.json(
      { error: "Subscription already linked to another account" },
      { status: 409 },
    );
  }
  return null;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await getAuthContext();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const parsedBody = await parseJsonBody(request, 16_000);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = activatePayPalSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscriptionId or tier" }, { status: 400 });
  }

  const { subscriptionId, tier } = parsed.data;
  const expectedPlanId = getPayPalPlanId(tier);
  if (!expectedPlanId) {
    return NextResponse.json({ error: "Plan is not configured" }, { status: 500 });
  }

  const verificationError = await verifyPayPalSubscriptionOwnership(
    subscriptionId,
    expectedPlanId,
    auth.user.id,
  );
  if (verificationError) return verificationError;

  const result = await activateUserPremium(auth.user.id, subscriptionId, tier);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
