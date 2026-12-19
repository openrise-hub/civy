import { z } from "zod";

export const ORG_MODES = ["agency", "campus"] as const;
export type OrgMode = (typeof ORG_MODES)[number];

export const ORG_ROLES = ["owner", "admin", "advisor", "member"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const SEAT_CODE_ROLES = ["admin", "advisor", "member"] as const;
export type SeatCodeRole = (typeof SEAT_CODE_ROLES)[number];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const ORG_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])?$/;

function isHttpsUrlOrEmpty(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const orgBrandKitSchema = z.object({
  displayName: z.string().trim().max(100).optional().default(""),
  accentColor: z
    .string()
    .trim()
    .refine((v) => v === "" || HEX_COLOR_RE.test(v), "Invalid hex color")
    .optional()
    .default(""),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isHttpsUrlOrEmpty, "Logo URL must use https://")
    .optional()
    .default(""),
  defaultTemplate: z.string().trim().max(40).optional().default(""),
  headerNote: z.string().trim().max(140).optional().default(""),
  footerText: z.string().trim().max(160).optional().default(""),
  hideCivyBranding: z.boolean().optional().default(false),
});

export type OrgBrandKit = z.infer<typeof orgBrandKitSchema>;

export const DEFAULT_BRAND_KIT: OrgBrandKit = {
  displayName: "",
  accentColor: "",
  logoUrl: "",
  defaultTemplate: "",
  headerNote: "",
  footerText: "",
  hideCivyBranding: false,
};

export const blindModeOptionsSchema = z.object({
  enabled: z.boolean().optional().default(false),
  maskLastName: z.boolean().optional().default(true),
  candidateAlias: z.string().trim().max(60).optional().default(""),
  maskContactInfo: z.boolean().optional().default(true),
  maskSocialHandles: z.boolean().optional().default(true),
  maskEmployers: z.boolean().optional().default(false),
  employerPlaceholder: z.string().trim().max(60).optional().default("Confidential Organization"),
  stripPhoto: z.boolean().optional().default(true),
});

export type BlindModeOptions = z.infer<typeof blindModeOptionsSchema>;

export const DEFAULT_BLIND_MODE: BlindModeOptions = {
  enabled: false,
  maskLastName: true,
  candidateAlias: "",
  maskContactInfo: true,
  maskSocialHandles: true,
  maskEmployers: false,
  employerPlaceholder: "Confidential Organization",
  stripPhoto: true,
};

export function normalizeOrgSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function normalizeSeatCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
}

export const createOrgInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().transform(normalizeOrgSlug).refine((s) => ORG_SLUG_RE.test(s)),
  mode: z.enum(ORG_MODES),
  allowedDomain: z.string().trim().toLowerCase().max(120).optional().default(""),
});

export type CreateOrgInput = z.infer<typeof createOrgInputSchema>;

export const updateOrgSettingsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  allowedDomain: z.string().trim().toLowerCase().max(120).optional().default(""),
  brandKit: orgBrandKitSchema,
  blindDefaults: blindModeOptionsSchema,
});

export type UpdateOrgSettingsInput = z.infer<typeof updateOrgSettingsSchema>;

export const generateSeatCodesInputSchema = z.object({
  count: z.number().int().min(1).max(50),
  maxUses: z.number().int().min(1).max(500).default(1),
  role: z.enum(SEAT_CODE_ROLES).default("member"),
  label: z.string().trim().max(80).optional().default(""),
  grantsProDays: z.number().int().min(0).max(730).default(30),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

export type GenerateSeatCodesInput = z.infer<typeof generateSeatCodesInputSchema>;

export const redeemSeatCodeInputSchema = z.object({
  code: z
    .string()
    .trim()
    .transform(normalizeSeatCodeInput)
    .refine((c) => c.length >= 6 && c.length <= 40),
});

export function normalizeBrandKit(raw: unknown): OrgBrandKit {
  const parsed = orgBrandKitSchema.safeParse(raw);
  return parsed.success ? parsed.data : { ...DEFAULT_BRAND_KIT };
}

export function normalizeBlindDefaults(raw: unknown): BlindModeOptions {
  const parsed = blindModeOptionsSchema.safeParse(raw);
  return parsed.success ? parsed.data : { ...DEFAULT_BLIND_MODE };
}
