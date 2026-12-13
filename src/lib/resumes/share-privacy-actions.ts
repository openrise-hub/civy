"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { isUuid } from "@/lib/resumes/defaults";
import {
  generateReviewToken,
  hashPasscode,
  type ReviewNote,
} from "@/lib/resumes/share-privacy";
import type { SharePrivacySettings } from "@/types/resume";

export interface UpdateSharePrivacyInput {
  hideEmail: boolean;
  hidePhone: boolean;
  hideLocation: boolean;
  passcodeAction: "keep" | "set" | "clear";
  newPasscode?: string | undefined;
  expiresAt?: string | undefined;
  reviewEnabled: boolean;
}

export interface SharePrivacyClientState {
  hideEmail: boolean;
  hidePhone: boolean;
  hideLocation: boolean;
  hasPasscode: boolean;
  expiresAt: string;
  reviewEnabled: boolean;
  reviewToken: string | null;
  reviewNotes: ReviewNote[];
}

function readExistingPrivacy(data: Record<string, unknown>): SharePrivacySettings {
  const metadata = (data.metadata ?? {}) as { sharePrivacy?: SharePrivacySettings };
  return metadata.sharePrivacy ?? {};
}

function readReviewNotes(data: Record<string, unknown>): ReviewNote[] {
  const raw = data.reviewNotes;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is ReviewNote =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as ReviewNote).id === "string" &&
      typeof (item as ReviewNote).comment === "string",
  );
}

function toClientState(
  privacy: SharePrivacySettings,
  notes: ReviewNote[],
): SharePrivacyClientState {
  return {
    hideEmail: Boolean(privacy.hideEmail),
    hidePhone: Boolean(privacy.hidePhone),
    hideLocation: Boolean(privacy.hideLocation),
    hasPasscode: Boolean(privacy.passcodeHash),
    expiresAt: privacy.expiresAt ?? "",
    reviewEnabled: Boolean(privacy.reviewEnabled),
    reviewToken: privacy.reviewEnabled ? (privacy.reviewToken ?? null) : null,
    reviewNotes: notes,
  };
}

export async function getSharePrivacyState(
  resumeId: string,
): Promise<{ ok: true; state: SharePrivacyClientState } | { ok: false; error: string }> {
  if (!isUuid(resumeId)) return { ok: false, error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("data")
    .eq("id", resumeId)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };
  const blob = (data.data ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    state: toClientState(readExistingPrivacy(blob), readReviewNotes(blob)),
  };
}

function resolveNextPasscodeHash(
  prevHash: string | undefined,
  action: UpdateSharePrivacyInput["passcodeAction"],
  newPasscode: string | undefined,
): { ok: true; hash: string | undefined } | { ok: false; error: string } {
  if (action === "clear") return { ok: true, hash: undefined };
  if (action === "keep") return { ok: true, hash: prevHash };
  const trimmed = newPasscode?.trim() ?? "";
  if (trimmed.length < 4 || trimmed.length > 64) {
    return { ok: false, error: "Passcode must be between 4 and 64 characters" };
  }
  return { ok: true, hash: hashPasscode(trimmed) };
}

function buildNextPrivacy(
  prev: SharePrivacySettings,
  input: UpdateSharePrivacyInput,
): { ok: true; next: SharePrivacySettings } | { ok: false; error: string } {
  const passcode = resolveNextPasscodeHash(prev.passcodeHash, input.passcodeAction, input.newPasscode);
  if (!passcode.ok) return passcode;

  const expiresAt = input.expiresAt?.trim() ?? "";
  const reviewToken = input.reviewEnabled ? (prev.reviewToken ?? generateReviewToken()) : prev.reviewToken;

  return {
    ok: true,
    next: {
      hideEmail: input.hideEmail,
      hidePhone: input.hidePhone,
      hideLocation: input.hideLocation,
      ...(passcode.hash ? { passcodeHash: passcode.hash } : {}),
      ...(expiresAt.length > 0 ? { expiresAt } : {}),
      reviewEnabled: input.reviewEnabled,
      ...(reviewToken ? { reviewToken } : {}),
    },
  };
}

export async function updateSharePrivacyAction(
  resumeId: string,
  input: UpdateSharePrivacyInput,
): Promise<{ ok: true; state: SharePrivacyClientState } | { ok: false; error: string }> {
  if (!isUuid(resumeId)) return { ok: false, error: "Invalid resume ID" };
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("data, slug")
    .eq("id", resumeId)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };
  const blob = (data.data ?? {}) as Record<string, unknown>;
  const built = buildNextPrivacy(readExistingPrivacy(blob), input);
  if (!built.ok) return built;

  const existingMetadata = (blob.metadata ?? {}) as Record<string, unknown>;
  const updatedData = {
    ...blob,
    metadata: { ...existingMetadata, sharePrivacy: built.next },
  };

  const { error: updateError } = await auth.supabase
    .from("resumes")
    .update({ data: updatedData })
    .eq("id", resumeId)
    .eq("user_id", auth.user.id);

  if (updateError) return { ok: false, error: "Failed to save privacy settings" };
  if (typeof data.slug === "string") revalidatePath(`/p/${data.slug}`);
  return { ok: true, state: toClientState(built.next, readReviewNotes(blob)) };
}

export async function deleteReviewNoteAction(
  resumeId: string,
  noteId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isUuid(resumeId) || !noteId) return { ok: false, error: "Invalid request" };
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const { data, error } = await auth.supabase
    .from("resumes")
    .select("data")
    .eq("id", resumeId)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };
  const blob = (data.data ?? {}) as Record<string, unknown>;
  const nextNotes = readReviewNotes(blob).filter((n) => n.id !== noteId);

  const { error: updateError } = await auth.supabase
    .from("resumes")
    .update({ data: { ...blob, reviewNotes: nextNotes } })
    .eq("id", resumeId)
    .eq("user_id", auth.user.id);

  if (updateError) return { ok: false, error: "Failed to remove note" };
  return { ok: true };
}
