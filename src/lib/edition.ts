export type CivyEdition = "cloud" | "community";

const DEFAULT_APP_URL = "https://civy.live";
const DEFAULT_CONTACT_EMAIL = "hello@civy.live";
const DEFAULT_LEGAL_ENTITY = "Civy";

function readNonEmpty(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function getCivyEdition(): CivyEdition {
  const raw = readNonEmpty(process.env.NEXT_PUBLIC_CIVY_EDITION)?.toLowerCase();
  if (raw === "community") {
    return "community";
  }
  return "cloud";
}

export function isCommunityEdition(): boolean {
  return getCivyEdition() === "community";
}

export function isCloudEdition(): boolean {
  return getCivyEdition() === "cloud";
}

export function getAppUrl(): string {
  const raw =
    readNonEmpty(process.env.NEXT_PUBLIC_APP_URL) ??
    readNonEmpty(process.env.NEXT_PUBLIC_SITE_URL) ??
    DEFAULT_APP_URL;
  return raw.replace(/\/+$/, "");
}

export function getContactEmail(): string {
  return readNonEmpty(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ?? DEFAULT_CONTACT_EMAIL;
}

export function getLegalEntityName(): string {
  return readNonEmpty(process.env.NEXT_PUBLIC_LEGAL_ENTITY) ?? DEFAULT_LEGAL_ENTITY;
}
