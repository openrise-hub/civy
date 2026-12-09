import type { Resume } from "@/types/resume";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHARE_SLUG_REGEX = /^[a-z0-9]{6,32}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isShareSlug(value: string): boolean {
  return SHARE_SLUG_REGEX.test(value);
}

export function createResumeId(): string {
  return crypto.randomUUID();
}

export function createDefaultMetadata(template = "modern"): Resume["metadata"] {
  return {
    template,
    showFooter: false,
    showTopNote: false,
    typography: { fontFamily: "inter", fontSize: "md" },
    colors: {
      background: "#ffffff",
      text: "#1f2937",
      accents: ["#2563eb", "#3b82f6", "#e5e7eb", "#6b7280"],
    },
  };
}

export function createDefaultResumeData(template = "modern"): {
  metadata: Resume["metadata"];
  personal: Resume["personal"];
  sections: Resume["sections"];
} {
  return {
    metadata: createDefaultMetadata(template),
    personal: {
      fullName: "",
      details: [],
    },
    sections: [],
  };
}

export function createEmptyResume(template = "modern"): Resume {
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
