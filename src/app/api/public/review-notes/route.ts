import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { isShareSlug } from "@/lib/resumes/defaults";
import { verifyReviewToken, type ReviewNote } from "@/lib/resumes/share-privacy";
import type { SharePrivacySettings } from "@/types/resume";

const MAX_REVIEW_NOTES = 50;

const reviewNoteRequestSchema = z.object({
  slug: z.string().trim().min(3).max(64),
  reviewToken: z.string().trim().min(8).max(64),
  sectionTitle: z.string().trim().min(1).max(80),
  authorName: z.string().trim().min(1).max(60),
  comment: z.string().trim().min(2).max(400),
});

async function parseReviewRequest(
  request: Request,
): Promise<z.infer<typeof reviewNoteRequestSchema> | null> {
  try {
    const raw: unknown = await request.json();
    const parsed = reviewNoteRequestSchema.safeParse(raw);
    return parsed.success && isShareSlug(parsed.data.slug) ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const input = await parseReviewRequest(request);
  if (!input) {
    return NextResponse.json({ error: "Please check your feedback fields" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, data")
    .eq("slug", input.slug)
    .eq("is_public", true)
    .is("deleted_at", null)
    .single();

  if (error) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const blob = (data.data ?? {}) as Record<string, unknown>;
  const privacy = (blob.metadata as { sharePrivacy?: SharePrivacySettings } | undefined)?.sharePrivacy;

  if (!privacy?.reviewEnabled || !verifyReviewToken(privacy.reviewToken, input.reviewToken)) {
    return NextResponse.json({ error: "Review link is invalid or disabled" }, { status: 403 });
  }

  const existing = Array.isArray(blob.reviewNotes) ? (blob.reviewNotes as ReviewNote[]) : [];
  const note: ReviewNote = {
    id: crypto.randomUUID(),
    sectionTitle: input.sectionTitle,
    authorName: input.authorName,
    comment: input.comment,
    createdAt: new Date().toISOString(),
  };

  const nextNotes = [note, ...existing].slice(0, MAX_REVIEW_NOTES);
  const { error: updateError } = await admin
    .from("resumes")
    .update({ data: { ...blob, reviewNotes: nextNotes } })
    .eq("id", String(data.id));

  if (updateError) {
    return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, note }, { status: 201 });
}
