import crypto from "node:crypto";
import type { SharePrivacySettings } from "@/types/resume";

export interface ReviewNote {
  id: string;
  sectionTitle: string;
  authorName: string;
  comment: string;
  createdAt: string;
}

const SCRYPT_KEYLEN = 32;

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  const salt = parts[0];
  const expectedHex = parts[1];
  if (!salt || !expectedHex || parts.length !== 2) return false;

  const derived = crypto.scryptSync(passcode, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getCookieSecret(passcodeHash: string): string {
  const serverKey = process.env.SUPABASE_SECRET_KEY?.trim();
  return serverKey && serverKey.length > 0 ? `${serverKey}:${passcodeHash}` : passcodeHash;
}

export function getUnlockCookieName(slug: string): string {
  return `civy_unlock_${slug.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function signUnlockCookie(slug: string, passcodeHash: string): string {
  return crypto
    .createHmac("sha256", getCookieSecret(passcodeHash))
    .update(`unlock:${slug}`)
    .digest("hex");
}

export function verifyUnlockCookie(
  slug: string,
  passcodeHash: string,
  cookieValue: string | undefined,
): boolean {
  if (!cookieValue) return false;
  const expected = Buffer.from(signUnlockCookie(slug, passcodeHash), "hex");
  const actual = Buffer.from(cookieValue, "hex");
  if (expected.length === 0 || expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function verifyReviewToken(
  expectedToken: string | undefined,
  providedToken: string | undefined,
): boolean {
  if (!expectedToken || !providedToken) return false;
  const expected = Buffer.from(expectedToken, "utf8");
  const actual = Buffer.from(providedToken, "utf8");
  if (expected.length === 0 || expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function generateReviewToken(): string {
  return crypto.randomBytes(12).toString("hex");
}

export function isShareLinkExpired(expiresAt: string | undefined): boolean {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return false;
  return parsed < Date.now();
}

const KNOWN_REFERRERS: readonly [string, string][] = [
  ["linkedin.", "LinkedIn"],
  ["github.", "GitHub"],
  ["x.com", "X / Twitter"],
  ["twitter.", "X / Twitter"],
  ["google.", "Google"],
];

export function sanitizeReferrerSource(refererHeader: string | null, srcParam: string | null): string {
  if (srcParam?.trim().toLowerCase() === "qr") return "QR Code";
  if (!refererHeader) return "Direct";
  try {
    const host = new URL(refererHeader).hostname.replace(/^www\./i, "").toLowerCase();
    if (!host) return "Direct";
    if (host === "t.co") return "X / Twitter";
    const matched = KNOWN_REFERRERS.find(([needle]) => host.includes(needle));
    return matched ? matched[1] : host.slice(0, 60);
  } catch {
    return "Direct";
  }
}

export function evaluatePublicPrivacyGate(input: {
  slug: string;
  title: string;
  privacy: SharePrivacySettings | undefined;
  unlockCookie: string | undefined;
}): { status: "expired" | "locked"; title: string } | null {
  if (isShareLinkExpired(input.privacy?.expiresAt)) {
    return { status: "expired", title: input.title };
  }
  if (
    input.privacy?.passcodeHash &&
    !verifyUnlockCookie(input.slug, input.privacy.passcodeHash, input.unlockCookie)
  ) {
    return { status: "locked", title: input.title };
  }
  return null;
}

export function resolveReviewAccess(
  privacy: SharePrivacySettings | undefined,
  rawData: Record<string, unknown>,
  reviewToken: string | undefined,
): { reviewMode: boolean; reviewNotes: ReviewNote[] } {
  const reviewMode =
    Boolean(privacy?.reviewEnabled) && verifyReviewToken(privacy?.reviewToken, reviewToken);
  const reviewNotes =
    reviewMode && Array.isArray(rawData.reviewNotes) ? (rawData.reviewNotes as ReviewNote[]) : [];
  return { reviewMode, reviewNotes };
}
