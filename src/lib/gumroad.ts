import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetchTimeout";
import { getGumroadPermalink, type PricingTier } from "@/lib/billing/plans";

const GUMROAD_API = "https://api.gumroad.com/v2";
const GUMROAD_TIMEOUT_MS = 12_000;

export type GumroadProduct = PricingTier;

const productsResponseSchema = z.object({
  success: z.boolean(),
  products: z
    .array(
      z.object({
        id: z.string(),
        custom_permalink: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

const purchaseSchema = z.object({
  email: z.string().optional(),
  subscription_id: z.string().optional(),
  refunded: z.boolean().optional(),
  chargebacked: z.boolean().optional(),
  subscription_cancelled_at: z.string().nullable().optional(),
  subscription_ended_at: z.string().nullable().optional(),
  subscription_failed_at: z.string().nullable().optional(),
});

const verifyLicenseResponseSchema = z.object({
  success: z.boolean(),
  purchase: purchaseSchema.optional(),
});

export type GumroadPurchase = z.infer<typeof purchaseSchema>;

export type VerifyLicenseResult =
  | { success: true; purchase: GumroadPurchase }
  | { success: false };

function getAccessToken(): string | null {
  const token = process.env.GUMROAD_ACCESS_TOKEN?.trim();
  return token && token.length > 0 ? token : null;
}

function getStoreId(): string | null {
  const storeId = process.env.NEXT_PUBLIC_GUMROAD_STORE_ID?.trim();
  return storeId && storeId.length > 0 ? storeId : null;
}

export function isGumroadConfigured(): boolean {
  return Boolean(getStoreId() && getAccessToken());
}

export function getGumroadProductUrl(tier: GumroadProduct): string | null {
  const storeId = getStoreId();
  if (!storeId) return null;
  return `https://${storeId}.gumroad.com/l/${getGumroadPermalink(tier)}`;
}

export function getProductPermalink(tier: GumroadProduct): string {
  return getGumroadPermalink(tier);
}

export function isActiveGumroadPurchase(purchase: GumroadPurchase): boolean {
  if (purchase.refunded === true) return false;
  if (purchase.chargebacked === true) return false;
  if (purchase.subscription_ended_at) return false;
  if (purchase.subscription_failed_at) return false;
  return true;
}

export async function getProductId(permalink: string): Promise<string | null> {
  const token = getAccessToken();
  if (!token) return null;

  try {
    const res = await fetchWithTimeout(
      `${GUMROAD_API}/products`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ access_token: token }),
      },
      GUMROAD_TIMEOUT_MS,
    );

    if (!res.ok) {
      console.error("Gumroad products API error:", res.status);
      return null;
    }

    const parsed = productsResponseSchema.safeParse(await res.json());
    if (!parsed.success || !parsed.data.success) return null;

    const product = parsed.data.products?.find(
      (entry) => entry.custom_permalink === permalink,
    );
    return product?.id ?? null;
  } catch (error) {
    console.error("Gumroad getProductId failed:", error);
    return null;
  }
}

export async function verifyLicense(
  productId: string,
  licenseKey: string,
): Promise<VerifyLicenseResult> {
  try {
    const res = await fetchWithTimeout(
      `${GUMROAD_API}/licenses/verify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          product_id: productId,
          license_key: licenseKey,
          increment_uses_count: "false",
        }),
      },
      GUMROAD_TIMEOUT_MS,
    );

    if (!res.ok) {
      console.error("Gumroad verifyLicense API error:", res.status);
      return { success: false };
    }

    const parsed = verifyLicenseResponseSchema.safeParse(await res.json());
    if (!parsed.success || !parsed.data.success || !parsed.data.purchase) {
      return { success: false };
    }

    return { success: true, purchase: parsed.data.purchase };
  } catch (error) {
    console.error("Gumroad verifyLicense failed:", error);
    return { success: false };
  }
}
