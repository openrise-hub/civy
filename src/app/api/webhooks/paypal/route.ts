import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyWebhookSignature } from "@/lib/paypal";
import { resolveTierFromPayPalPlanId } from "@/lib/billing/plans";
import {
  activateUserPremium,
  claimWebhookEvent,
  findSubscriptionOwner,
  revokeUserPremium,
} from "@/lib/billing/admin";

const paypalWebhookSchema = z.object({
  id: z.string().min(1).optional(),
  event_type: z.string().min(1),
  resource: z.object({
    id: z.string().min(1),
    plan_id: z.string().optional(),
    custom_id: z.string().optional(),
  }),
});

type PayPalWebhookEvent = z.infer<typeof paypalWebhookSchema>;

const CANCELLATION_EVENTS = new Set([
  "BILLING.SUBSCRIPTION.CANCELLED",
  "BILLING.SUBSCRIPTION.EXPIRED",
  "BILLING.SUBSCRIPTION.SUSPENDED",
]);

async function processPayPalEvent(
  event: PayPalWebhookEvent,
  userId: string,
): Promise<NextResponse> {
  if (event.event_type === "BILLING.SUBSCRIPTION.ACTIVATED") {
    const tier = resolveTierFromPayPalPlanId(event.resource.plan_id);
    if (!tier) {
      console.error("Unrecognized PayPal plan ID in webhook:", event.resource.plan_id);
      return NextResponse.json({ error: "Unrecognized plan ID" }, { status: 400 });
    }

    const result = await activateUserPremium(userId, event.resource.id, tier);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    console.info(`PayPal subscription activated for user: ${userId} (${tier})`);
    return NextResponse.json({ received: true });
  }

  if (CANCELLATION_EVENTS.has(event.event_type)) {
    const result = await revokeUserPremium(userId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    console.info("PayPal subscription revoked for user:", userId);
  }

  return NextResponse.json({ received: true });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const rawBody = await request.text();
    const isValid = await verifyWebhookSignature(request.headers, rawBody);
    if (!isValid) {
      console.warn("PayPal webhook signature verification failed");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawBody) as unknown;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const parsed = paypalWebhookSchema.safeParse(rawJson);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }

    const event = parsed.data;
    const eventKey = event.id
      ? `paypal:${event.id}`
      : `paypal:${event.event_type}:${event.resource.id}`;

    if (!claimWebhookEvent(eventKey)) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    const userId = event.resource.custom_id ?? (await findSubscriptionOwner(event.resource.id));
    if (!userId) {
      console.error("Could not find user for PayPal subscription:", event.resource.id);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return await processPayPalEvent(event, userId);
  } catch (error) {
    console.error("PayPal webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
