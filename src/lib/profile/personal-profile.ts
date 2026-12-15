import type { Item, PersonalInfo } from "@/types/resume";
import { createResumeId } from "@/lib/resumes/defaults";
import { personalInfoSchema } from "@/lib/resumes/resume-schema";

export type PersonalProfile = PersonalInfo;

export function parsePersonalProfile(raw: unknown): PersonalProfile | null {
  const parsed = personalInfoSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data as PersonalProfile;
}

function itemHasValue(item: Item): boolean {
  if (item.type === "link") return item.value.url.trim().length > 0;
  if (typeof item.value === "string") return item.value.trim().length > 0;
  return false;
}

export function isPersonalProfileEmpty(profile: PersonalProfile | null | undefined): boolean {
  if (!profile) return true;
  const hasHeader = profile.fullName.trim().length > 0 || (profile.jobTitle?.trim().length ?? 0) > 0;
  return !hasHeader && !profile.details.some(itemHasValue);
}

export function normalizePersonalProfile(personal: PersonalInfo): PersonalProfile {
  const avatar = personal.avatar?.trim();
  const jobTitle = personal.jobTitle?.trim();
  return {
    fullName: personal.fullName.trim(),
    ...(jobTitle ? { jobTitle } : {}),
    ...(avatar ? { avatar } : {}),
    details: personal.details.filter(itemHasValue).map((item) => ({ ...item })),
  };
}

export function instantiatePersonalProfile(profile: PersonalProfile): PersonalInfo {
  return {
    fullName: profile.fullName,
    ...(profile.jobTitle ? { jobTitle: profile.jobTitle } : {}),
    ...(profile.avatar ? { avatar: profile.avatar } : {}),
    details: profile.details.map((item) => ({ ...item, id: createResumeId() })),
  };
}

function contactKey(item: Item): string {
  if (item.type === "link") return `link:${item.value.url.trim().toLowerCase()}`;
  if (typeof item.value === "string") return `${item.type}:${item.value.trim().toLowerCase()}`;
  return `${item.type}:${item.id}`;
}

export function personalProfilesMatch(a: PersonalInfo, b: PersonalProfile | null): boolean {
  if (!b) return false;
  const left = normalizePersonalProfile(a);
  const sameHeader =
    left.fullName === b.fullName &&
    (left.jobTitle ?? "") === (b.jobTitle ?? "") &&
    (left.avatar ?? "") === (b.avatar ?? "");
  if (!sameHeader || left.details.length !== b.details.length) return false;
  const rightKeys = new Set(b.details.map(contactKey));
  return left.details.every((item) => rightKeys.has(contactKey(item)));
}
