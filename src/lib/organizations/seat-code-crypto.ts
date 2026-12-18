import "server-only";
import crypto from "node:crypto";
import { normalizeSeatCodeInput } from "./org-schema";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    const idx = (bytes[i] ?? 0) % CODE_ALPHABET.length;
    out += CODE_ALPHABET.charAt(idx);
  }
  return out;
}

export function hashSeatCode(rawCode: string): string {
  const normalized = normalizeSeatCodeInput(rawCode);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export function generateSeatCodeRaw(): {
  raw: string;
  prefix: string;
  hash: string;
} {
  const partA = randomSegment(4);
  const partB = randomSegment(4);
  const raw = `CIVY-${partA}-${partB}`;
  return {
    raw,
    prefix: `CIVY-${partA}`,
    hash: hashSeatCode(raw),
  };
}
