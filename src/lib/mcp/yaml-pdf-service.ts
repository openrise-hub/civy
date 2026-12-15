import "server-only";
import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAppUrl } from "@/lib/edition";
import { formatResumeValidationError } from "@/lib/resumes/queries";
import { computeResumeReadiness, type ResumeReadiness } from "@/lib/resumes/readiness";
import { resumeDataSchema } from "@/lib/resumes/resume-schema";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  parseYamlToResumePayload,
  serializeResumeToDeclarativeYaml,
} from "./declarative-yaml";
import { renderResumePdfBuffer } from "./pdf-export";
import { mergePreservedResumeFields, stripSensitiveResumeMetadata } from "./resume-builder";
import { buildUrls, ensureResumeQuota, hydrateRow, type ServiceResult } from "./resume-queries";
import type { McpRenderYamlToPdfInput } from "./schemas";

const MAX_INLINE_BASE64_BYTES = 2_500_000;

export interface YamlToPdfReport {
  resumeId: string;
  title: string;
  template: string;
  filename: string;
  mimeType: "application/pdf";
  sizeBytes: number;
  downloadUrl: string;
  editorUrl: string;
  publicUrl: string | null;
  readiness: ResumeReadiness;
  yaml: string;
  base64?: string;
}

interface StoredResumeRow {
  id: unknown;
  title: unknown;
  is_public: unknown;
  slug: unknown;
  data: unknown;
}

async function saveYamlCreate(
  admin: SupabaseClient,
  userId: string,
  title: string,
  data: ReturnType<typeof resumeDataSchema.parse>,
): Promise<ServiceResult<StoredResumeRow>> {
  const quota = await ensureResumeQuota(admin, userId);
  if (!quota.ok) return quota;

  const { data: created, error } = await admin
    .from("resumes")
    .insert({ user_id: userId, title, data, is_public: false })
    .select("id, title, is_public, slug, data")
    .single();

  if (error) return { ok: false, error: "Failed to save YAML resume" };
  revalidatePath("/dashboard");
  return { ok: true, data: created };
}

async function saveYamlUpdate(
  admin: SupabaseClient,
  userId: string,
  resumeId: string,
  title: string,
  data: ReturnType<typeof resumeDataSchema.parse>,
): Promise<ServiceResult<StoredResumeRow>> {
  const { data: existing, error: fetchError } = await admin
    .from("resumes")
    .select("id, slug, data")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { ok: false, error: "Resume not found" };

  const merged = resumeDataSchema.safeParse(mergePreservedResumeFields(data, existing.data));
  if (!merged.success) {
    return { ok: false, error: formatResumeValidationError(merged.error.issues) };
  }

  const { data: updated, error: updateError } = await admin
    .from("resumes")
    .update({ title, data: merged.data })
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select("id, title, is_public, slug, data")
    .single();

  if (updateError) return { ok: false, error: "Failed to update resume from YAML" };

  revalidatePath("/dashboard");
  revalidatePath(`/editor/${resumeId}`);
  if (typeof updated.slug === "string") revalidatePath(`/p/${updated.slug}`);
  return { ok: true, data: updated };
}

export async function renderYamlToPdfForMcp(
  userId: string,
  input: McpRenderYamlToPdfInput,
): Promise<ServiceResult<YamlToPdfReport>> {
  const parsed = parseYamlToResumePayload(input.yaml, input.title);
  if (!parsed.ok) return parsed;

  const admin = createAdminClient();
  const saved = input.resumeId
    ? await saveYamlUpdate(admin, userId, input.resumeId, parsed.payload.title, parsed.payload.data)
    : await saveYamlCreate(admin, userId, parsed.payload.title, parsed.payload.data);

  if (!saved.ok) return saved;

  try {
    const resumeId = String(saved.data.id);
    const hydrated = hydrateRow(saved.data);
    const safeResume = stripSensitiveResumeMetadata(hydrated);
    const { buffer, filename } = await renderResumePdfBuffer(hydrated);
    const isPublic = Boolean(saved.data.is_public);
    const slug = typeof saved.data.slug === "string" ? saved.data.slug : null;
    const { editorUrl, publicUrl } = buildUrls(resumeId, isPublic, slug);
    const base64 =
      input.includeBase64 && buffer.length <= MAX_INLINE_BASE64_BYTES
        ? buffer.toString("base64")
        : undefined;

    return {
      ok: true,
      data: {
        resumeId,
        title: safeResume.title,
        template: safeResume.metadata.template,
        filename,
        mimeType: "application/pdf",
        sizeBytes: buffer.length,
        downloadUrl: `${getAppUrl()}/api/v1/resumes/${resumeId}/pdf`,
        editorUrl,
        publicUrl,
        readiness: computeResumeReadiness(safeResume),
        yaml: serializeResumeToDeclarativeYaml(safeResume),
        ...(base64 ? { base64 } : {}),
      },
    };
  } catch {
    return { ok: false, error: "Failed to render YAML resume to PDF" };
  }
}
