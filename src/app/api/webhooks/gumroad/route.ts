import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  activateUserPremium,
  claimWebhookEvent,
  findProfileIdByEmail,
  revokeUserPremium,
} from "@/lib/billing/admin";
import { resolveTierFromGumroadPermalink } from "@/lib/billing/plans";

const gumroadWebhookSchema = z.object({
  resource_name: z.string().min(1),
  email: z.email().optional(),
  product_permalink: z.string().optional(),
  permalink: z.string().optional(),
  subscription_id: z.string().optional(),
  sale_id: z.string().optional(),
});

type GumroadWebhookEvent = z.infer<typeof gumroadWebhookSchema>;

const REVOKE_EVENTS = new Set(["cancellation", "subscription_ended", "refund"]);
const ACTIVATE_EVENTS = new Set(["sale", "subscription_restarted"]);

function verifyGumroadSignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  const key = process.env.GUMROAD_ACCESS_TOKEN?.trim();
  if (!key) return false;

  const expectedHex = crypto.createHmac("sha256", key).update(body).digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const actualBuf = Buffer.from(signature.trim().toLowerCase(), "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function handleRevoke(email: string | undefined): Promise<NextResponse> {
  if (!email) return NextResponse.json({ received: true });
  const userId = await findProfileIdByEmail(email);
  if (!userId) return NextResponse.json({ received: true });

  const result = await revokeUserPremium(userId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}

async function handleActivate(event: GumroadWebhookEvent): Promise<NextResponse> {
  const permalink = event.product_permalink ?? event.permalink;
  if (!event.email || !permalink) {
    return NextResponse.json({ error: "Missing email or product permalink" }, { status: 400 });
  }

  const tier = resolveTierFromGumroadPermalink(permalink);
  if (!tier) {
    return NextResponse.json({ error: "Unrecognized product permalink" }, { status: 400 });
  }

  const userId = await findProfileIdByEmail(event.email);
  if (!userId) return NextResponse.json({ received: true });

  const result = await activateUserPremium(userId, event.subscription_id ?? "", tier);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}

export async function POST(request: Request): Promise<NextResponse> {
  const rawBody = await request.text();
  if (!verifyGumroadSignature(rawBody, request.headers.get("X-Gumroad-Signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = gumroadWebhookSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const event = parsed.data;
  const eventIdentity = event.sale_id ?? event.subscription_id ?? event.email ?? "unknown";
  if (!claimWebhookEvent(`gumroad:${event.resource_name}:${eventIdentity}`)) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (REVOKE_EVENTS.has(event.resource_name)) {
    return handleRevoke(event.email);
  }
  if (ACTIVATE_EVENTS.has(event.resource_name)) {
    return handleActivate(event);
  }

  return NextResponse.json({ received: true });
}
