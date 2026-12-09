import "server-only";
import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetchTimeout";

const PAYPAL_API_URL =
  process.env.PAYPAL_API_URL ?? "https://api-m.sandbox.paypal.com";

const PAYPAL_TIMEOUT_MS = 12_000;

interface TokenCache {
  token: string;
  expiresAt: number;
}

let tokenCache: TokenCache | null = null;

const oauthTokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const verifySignatureResponseSchema = z.object({
  verification_status: z.string(),
});

const planDetailsSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  billing_cycles: z
    .array(
      z.object({
        tenure_type: z.enum(["REGULAR", "TRIAL"]),
        pricing_scheme: z
          .object({
            fixed_price: z
              .object({
                value: z.string(),
                currency_code: z.string(),
              })
              .optional(),
          })
          .optional(),
      }),
    )
    .optional(),
});

const subscriptionDetailsSchema = z.object({
  id: z.string(),
  status: z.string(),
  plan_id: z.string().optional(),
  custom_id: z.string().optional(),
});

export type PayPalSubscriptionDetails = z.infer<typeof subscriptionDetailsSchema>;

const reviseResponseSchema = z.object({
  links: z
    .array(
      z.object({
        rel: z.string(),
        href: z.string(),
      }),
    )
    .optional(),
});

export async function getPayPalAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_SECRET;

  if (!clientId || !secret) {
    throw new Error("PayPal credentials not configured");
  }

  const response = await fetchWithTimeout(
    `${PAYPAL_API_URL}/v1/oauth2/token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}`,
      },
      body: "grant_type=client_credentials",
    },
    PAYPAL_TIMEOUT_MS,
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PayPal OAuth2 token request failed: ${response.status} ${text}`);
  }

  const parsed = oauthTokenSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Invalid PayPal OAuth2 token payload");
  }

  tokenCache = {
    token: parsed.data.access_token,
    expiresAt: Date.now() + Math.max(0, parsed.data.expires_in - 60) * 1000,
  };

  return tokenCache.token;
}

function extractPayPalHeaders(headers: Headers): {
  transmissionId: string;
  transmissionTime: string;
  transmissionSig: string;
  certUrl: string;
  authAlgo: string;
} | null {
  const transmissionId = headers.get("paypal-transmission-id");
  const transmissionTime = headers.get("paypal-transmission-time");
  const transmissionSig = headers.get("paypal-transmission-sig");
  const certUrl = headers.get("paypal-cert-url");
  const authAlgo = headers.get("paypal-auth-algo");

  if (!transmissionId || !transmissionTime || !transmissionSig || !certUrl || !authAlgo) {
    return null;
  }

  return { transmissionId, transmissionTime, transmissionSig, certUrl, authAlgo };
}

export async function verifyWebhookSignature(
  headers: Headers,
  rawBody: string,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    console.error("PAYPAL_WEBHOOK_ID is not configured; rejecting webhook");
    return false;
  }

  const parsedHeaders = extractPayPalHeaders(headers);
  if (!parsedHeaders) {
    console.warn("Missing PayPal verification headers");
    return false;
  }

  let webhookEvent: unknown;
  try {
    webhookEvent = JSON.parse(rawBody) as unknown;
  } catch {
    return false;
  }

  try {
    const accessToken = await getPayPalAccessToken();
    const verifyResponse = await fetchWithTimeout(
      `${PAYPAL_API_URL}/v1/notifications/verify-webhook-signature`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          auth_algo: parsedHeaders.authAlgo,
          cert_url: parsedHeaders.certUrl,
          transmission_id: parsedHeaders.transmissionId,
          transmission_sig: parsedHeaders.transmissionSig,
          transmission_time: parsedHeaders.transmissionTime,
          webhook_id: webhookId,
          webhook_event: webhookEvent,
        }),
      },
      PAYPAL_TIMEOUT_MS,
    );

    if (!verifyResponse.ok) {
      const errorText = await verifyResponse.text();
      console.error("PayPal verification API error:", verifyResponse.status, errorText);
      return false;
    }

    const parsed = verifySignatureResponseSchema.safeParse(await verifyResponse.json());
    return parsed.success && parsed.data.verification_status === "SUCCESS";
  } catch (error) {
    console.error("PayPal webhook verification error:", error);
    return false;
  }
}

export async function getPayPalPlanDetails(
  planId: string,
): Promise<{ value: string; currency: string } | null> {
  if (!planId) return null;

  try {
    const accessToken = await getPayPalAccessToken();
    const response = await fetchWithTimeout(
      `${PAYPAL_API_URL}/v1/billing/plans/${encodeURIComponent(planId)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      },
      PAYPAL_TIMEOUT_MS,
    );

    if (!response.ok) {
      const text = await response.text();
      console.error(`PayPal get plan details error (${planId}):`, response.status, text);
      return null;
    }

    const parsed = planDetailsSchema.safeParse(await response.json());
    if (!parsed.success) return null;

    const regularCycle = parsed.data.billing_cycles?.find(
      (cycle) => cycle.tenure_type === "REGULAR",
    );
    const fixedPrice = regularCycle?.pricing_scheme?.fixed_price;
    if (!fixedPrice) return null;

    return {
      value: fixedPrice.value,
      currency: fixedPrice.currency_code,
    };
  } catch (error) {
    console.error("PayPal get plan details error:", error);
    return null;
  }
}

export async function cancelPayPalSubscription(
  subscriptionId: string,
  reason = "User requested cancellation",
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const accessToken = await getPayPalAccessToken();
    const response = await fetchWithTimeout(
      `${PAYPAL_API_URL}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ reason }),
      },
      PAYPAL_TIMEOUT_MS,
    );

    if (!response.ok && response.status !== 204) {
      const text = await response.text();
      console.error("PayPal cancel subscription error:", response.status, text);
      return { ok: false, error: `PayPal API error: ${response.status}` };
    }

    return { ok: true };
  } catch (error) {
    console.error("PayPal cancel subscription error:", error);
    return { ok: false, error: "Failed to cancel subscription with PayPal" };
  }
}

export async function revisePayPalSubscription(
  subscriptionId: string,
  newPlanId: string,
): Promise<{ ok: true; approvalUrl?: string } | { ok: false; error: string }> {
  try {
    const accessToken = await getPayPalAccessToken();
    const response = await fetchWithTimeout(
      `${PAYPAL_API_URL}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}/revise`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ plan_id: newPlanId }),
      },
      PAYPAL_TIMEOUT_MS,
    );

    if (!response.ok) {
      const text = await response.text();
      console.error("PayPal revise subscription error:", response.status, text);
      return { ok: false, error: `PayPal API error: ${response.status}` };
    }

    const parsed = reviseResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      return { ok: false, error: "Invalid PayPal revise response" };
    }

    const approvalLink = parsed.data.links?.find((link) => link.rel === "approve");
    return approvalLink?.href
      ? { ok: true, approvalUrl: approvalLink.href }
      : { ok: true };
  } catch (error) {
    console.error("PayPal revise subscription error:", error);
    return { ok: false, error: "Failed to revise subscription with PayPal" };
  }
}

export async function getPayPalSubscriptionDetails(
  subscriptionId: string,
): Promise<PayPalSubscriptionDetails | null> {
  try {
    const accessToken = await getPayPalAccessToken();
    const response = await fetchWithTimeout(
      `${PAYPAL_API_URL}/v1/billing/subscriptions/${encodeURIComponent(subscriptionId)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      },
      PAYPAL_TIMEOUT_MS,
    );

    if (!response.ok) {
      const text = await response.text();
      console.error(
        `PayPal get subscription details error (${subscriptionId}):`,
        response.status,
        text,
      );
      return null;
    }

    const parsed = subscriptionDetailsSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch (error) {
    console.error("PayPal get subscription details error:", error);
    return null;
  }
}
