import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isShareSlug } from "@/lib/resumes/defaults";
import {
  getUnlockCookieName,
  signUnlockCookie,
  verifyPasscode,
} from "@/lib/resumes/share-privacy";
import type { SharePrivacySettings } from "@/types/resume";

const verifySchema = z.object({
  slug: z.string().trim().min(3).max(64),
  passcode: z.string().min(1).max(64),
});

export async function POST(request: Request): Promise<NextResponse> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(raw);
  if (!parsed.success || !isShareSlug(parsed.data.slug)) {
    return NextResponse.json({ error: "Invalid passcode request" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resumes")
    .select("data")
    .eq("slug", parsed.data.slug)
    .eq("is_public", true)
    .is("deleted_at", null)
    .single();

  if (error) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const blob = (data.data ?? {}) as { metadata?: { sharePrivacy?: SharePrivacySettings } };
  const passcodeHash = blob.metadata?.sharePrivacy?.passcodeHash;
  if (!passcodeHash) {
    return NextResponse.json({ ok: true });
  }

  if (!verifyPasscode(parsed.data.passcode, passcodeHash)) {
    return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    getUnlockCookieName(parsed.data.slug),
    signUnlockCookie(parsed.data.slug, passcodeHash),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: `/p/${parsed.data.slug}`,
      maxAge: 60 * 60 * 24,
    },
  );
  return response;
}
