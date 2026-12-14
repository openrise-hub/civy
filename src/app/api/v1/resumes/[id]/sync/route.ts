import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { parsePersonalToken, verifyTokenSecret } from "@/lib/api/personal-token";
import { isUuid } from "@/lib/resumes/defaults";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import {
  parseImportedResumeFile,
  serializeResumeToJson,
  serializeResumeToYaml,
} from "@/lib/resumes/import-export";
import { resumeDataSchema } from "@/lib/resumes/resume-schema";

const MAX_SYNC_BYTES = 200_000;

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function authenticateBearerUser(request: Request): Promise<string | null> {
  const parsed = parsePersonalToken(request.headers.get("authorization"));
  if (!parsed) return null;

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(parsed.userId);
  if (error) return null;

  const storedHash = (data.user.app_metadata as { civy_api_token_hash?: unknown }).civy_api_token_hash;
  if (typeof storedHash !== "string") return null;
  if (!verifyTokenSecret(parsed.secret, storedHash)) return null;

  return data.user.id;
}

export async function GET(request: Request, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });
  }

  const userId = await authenticateBearerUser(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, is_public, slug, data")
    .eq("id", id)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (error) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const hydrated = hydrateResumeFromRecord({
    id: String(data.id),
    title: String(data.title),
    isPublic: Boolean(data.is_public),
    data: (data.data ?? {}) as Record<string, unknown>,
  });

  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("yaml")) {
    return new NextResponse(serializeResumeToYaml(hydrated), {
      status: 200,
      headers: { "Content-Type": "application/yaml; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return new NextResponse(serializeResumeToJson(hydrated), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function resolveSyncFilename(contentType: string): string {
  return contentType.toLowerCase().includes("json") ? "sync.json" : "sync.yaml";
}

async function parseValidatedSyncBody(
  request: Request,
): Promise<
  | { ok: true; title: string; data: ReturnType<typeof resumeDataSchema.parse> }
  | { ok: false; status: number; error: string }
> {
  const rawText = await request.text();
  if (!rawText.trim() || rawText.length > MAX_SYNC_BYTES) {
    return { ok: false, status: 413, error: "Payload must be between 1 byte and 200 KB" };
  }
  const filename = resolveSyncFilename(request.headers.get("content-type") ?? "");
  const parsedFile = parseImportedResumeFile({ filename, text: rawText });
  if (!parsedFile.ok) return { ok: false, status: 400, error: parsedFile.error };
  const validated = resumeDataSchema.safeParse(parsedFile.draft.data);
  if (!validated.success) {
    return { ok: false, status: 400, error: "Resume structure failed validation" };
  }
  return { ok: true, title: parsedFile.draft.title, data: validated.data };
}

function mergePreservedFields(
  incoming: ReturnType<typeof resumeDataSchema.parse>,
  existingRaw: unknown,
): Record<string, unknown> {
  const existing = (existingRaw ?? {}) as { metadata?: { sharePrivacy?: unknown }; reviewNotes?: unknown };
  return {
    ...incoming,
    metadata: {
      ...incoming.metadata,
      ...(existing.metadata?.sharePrivacy !== undefined
        ? { sharePrivacy: existing.metadata.sharePrivacy }
        : {}),
    },
    ...(existing.reviewNotes !== undefined ? { reviewNotes: existing.reviewNotes } : {}),
  };
}

export async function PUT(request: Request, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });

  const userId = await authenticateBearerUser(request);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = await parseValidatedSyncBody(request);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });

  const admin = createAdminClient();
  const { data: existing, error: fetchError } = await admin
    .from("resumes")
    .select("id, slug, data")
    .eq("id", id)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (fetchError) return NextResponse.json({ error: "Resume not found" }, { status: 404 });

  const { error: updateError } = await admin
    .from("resumes")
    .update({ title: parsed.title, data: mergePreservedFields(parsed.data, existing.data) })
    .eq("id", id)
    .eq("user_id", userId);

  if (updateError) return NextResponse.json({ error: "Failed to sync resume" }, { status: 500 });

  const slug = typeof existing.slug === "string" ? existing.slug : null;
  if (slug) revalidatePath(`/p/${slug}`);
  return NextResponse.json({ ok: true, id, slug, updatedAt: new Date().toISOString() });
}
