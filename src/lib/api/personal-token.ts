import crypto from "node:crypto";
import { isUuid } from "@/lib/resumes/defaults";

const TOKEN_PREFIX = "cvy_";

export interface GeneratedPersonalToken {
  token: string;
  hash: string;
  preview: string;
}

export interface ParsedPersonalToken {
  userId: string;
  secret: string;
}

export function hashTokenSecret(secret: string): string {
  return crypto.createHash("sha256").update(secret, "utf8").digest("hex");
}

export function generatePersonalToken(userId: string): GeneratedPersonalToken {
  const secret = crypto.randomBytes(24).toString("hex");
  const token = `${TOKEN_PREFIX}${userId}.${secret}`;
  return {
    token,
    hash: hashTokenSecret(secret),
    preview: `${TOKEN_PREFIX}${userId.slice(0, 8)}...${secret.slice(-4)}`,
  };
}

export function parsePersonalToken(rawHeader: string | null): ParsedPersonalToken | null {
  if (!rawHeader) return null;
  const trimmed = rawHeader.trim();
  const token = /^bearer\s+/i.test(trimmed) ? trimmed.replace(/^bearer\s+/i, "").trim() : trimmed;
  if (!token.startsWith(TOKEN_PREFIX)) return null;

  const rest = token.slice(TOKEN_PREFIX.length);
  const dotIdx = rest.indexOf(".");
  if (dotIdx <= 0) return null;

  const userId = rest.slice(0, dotIdx);
  const secret = rest.slice(dotIdx + 1);
  if (!isUuid(userId) || !/^[a-f0-9]{48}$/i.test(secret)) return null;

  return { userId, secret };
}

export function verifyTokenSecret(secret: string, storedHash: string | undefined): boolean {
  if (!storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const candidate = Buffer.from(hashTokenSecret(secret), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}
