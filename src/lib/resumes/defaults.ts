import type { Resume } from "@/types/resume";
import { DEFAULT_TEMPLATE } from "@/constants/limits";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHARE_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/i;
const VANITY_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/;
const RESERVED_SLUGS = new Set([
  "api",
  "app",
  "auth",
  "admin",
  "callback",
  "civy",
  "dashboard",
  "editor",
  "help",
  "login",
  "logout",
  "onboarding",
  "pricing",
  "privacy",
  "public",
  "reset-password",
  "settings",
  "signup",
  "support",
  "terms",
  "trash",
  "upgrade",
]);

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isShareSlug(value: string): boolean {
  return SHARE_SLUG_REGEX.test(value);
}

export function normalizeVanitySlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function validateVanitySlug(raw: string): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = normalizeVanitySlug(raw);
  if (slug.length < 3 || slug.length > 48) {
    return { ok: false, error: "Link must be between 3 and 48 characters" };
  }
  if (!VANITY_SLUG_REGEX.test(slug)) {
    return { ok: false, error: "Use lowercase letters, numbers, and hyphens only" };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { ok: false, error: "This link name is reserved" };
  }
  return { ok: true, slug };
}

export function createResumeId(): string {
  return crypto.randomUUID();
}

export function createDefaultMetadata(template: string = DEFAULT_TEMPLATE): Resume["metadata"] {
  return {
    template,
    showFooter: false,
    showTopNote: false,
    typography: { fontFamily: "inter", fontSize: "md" },
    colors: {
      background: "#ffffff",
      text: "#1e293b",
      accents: ["#0b1215", "#334155", "#e2e8f0", "#475569"],
    },
  };
}

export function createDefaultResumeData(
  template: string = DEFAULT_TEMPLATE,
  personal?: Resume["personal"] | null,
): {
  metadata: Resume["metadata"];
  personal: Resume["personal"];
  sections: Resume["sections"];
} {
  return {
    metadata: createDefaultMetadata(template),
    personal: personal ?? {
      fullName: "",
      details: [],
    },
    sections: [],
  };
}

export function createEmptyResume(template: string = DEFAULT_TEMPLATE): Resume {
  const now = new Date().toISOString();
  return {
    id: "",
    userId: "",
    title: "",
    isPublic: false,
    ...createDefaultResumeData(template),
    createdAt: now,
    updatedAt: now,
  };
}
