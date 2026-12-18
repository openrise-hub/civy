import { z } from "zod";

export const AVAILABILITY_OPTIONS = ["open", "passive", "not_looking"] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_OPTIONS)[number];

export const WORK_MODES = ["remote", "hybrid", "onsite"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const discoveryMetaSchema = z.object({
  headline: z.string().trim().max(160).optional().default(""),
  roleTags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  locationRegion: z.string().trim().max(80).optional().default(""),
  availability: z.enum(AVAILABILITY_OPTIONS).optional().default("open"),
  workModes: z.array(z.enum(WORK_MODES)).max(3).optional().default([]),
  contextVault: z.string().trim().max(4000).optional().default(""),
  allowAiQa: z.boolean().optional().default(true),
});

export type DiscoveryMeta = z.infer<typeof discoveryMetaSchema>;

export const updateDiscoveryInputSchema = discoveryMetaSchema.extend({
  discoverable: z.boolean(),
});

export type UpdateDiscoveryInput = z.infer<typeof updateDiscoveryInputSchema>;

export const publicAskRequestSchema = z.object({
  slug: z.string().trim().min(2).max(64),
  question: z.string().trim().min(4).max(400),
  locale: z.string().trim().max(12).optional(),
});

export type PublicAskRequest = z.infer<typeof publicAskRequestSchema>;

export const DEFAULT_DISCOVERY_META: DiscoveryMeta = {
  headline: "",
  roleTags: [],
  locationRegion: "",
  availability: "open",
  workModes: [],
  contextVault: "",
  allowAiQa: true,
};

export function normalizeDiscoveryMeta(raw: unknown): DiscoveryMeta {
  const parsed = discoveryMetaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ...DEFAULT_DISCOVERY_META };
  }
  return {
    headline: parsed.data.headline,
    roleTags: Array.from(new Set(parsed.data.roleTags)),
    locationRegion: parsed.data.locationRegion,
    availability: parsed.data.availability,
    workModes: Array.from(new Set(parsed.data.workModes)),
    contextVault: parsed.data.contextVault,
    allowAiQa: parsed.data.allowAiQa,
  };
}
