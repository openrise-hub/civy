import "server-only";
import { revalidatePath } from "next/cache";
import { RESUME_LIMITS } from "@/constants/limits";
import { getAppUrl } from "@/lib/edition";
import { serializeResumeToJson } from "@/lib/resumes/import-export";
import { serializeResumeToDeclarativeYaml } from "./declarative-yaml";
import { computeResumeReadiness, type ResumeReadiness } from "@/lib/resumes/readiness";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Resume } from "@/types/resume";
import { renderResumePdfBuffer } from "./pdf-export";
import {
  buildCreateResumePayload,
  buildUpdateResumePayload,
  stripSensitiveResumeMetadata,
} from "./resume-builder";
import {
  buildSummary,
  buildUrls,
  ensureResumeQuota,
  hydrateRow,
  resolveTargetSlug,
  type ResumeSummary,
  type ServiceResult,
} from "./resume-queries";
import type { McpCreateResumeInput, McpUpdateResumeInput } from "./schemas";

export type { ServiceResult };

interface ResumeDetailReport {
  resumeId: string;
  title: string;
  isPublic: boolean;
  slug: string | null;
  publicUrl: string | null;
  editorUrl: string;
  readiness: ResumeReadiness;
  format: "json" | "yaml";
  serialized: string;
  resume: Resume;
}

interface ReadinessReport {
  resumeId: string;
  title: string;
  readiness: ResumeReadiness;
  editorUrl: string;
  publicUrl: string | null;
}

interface PublishReport {
  resumeId: string;
  title: string;
  isPublic: boolean;
  slug: string | null;
  publicUrl: string | null;
  editorUrl: string;
}

export interface PdfExportReport {
  resumeId: string;
  title: string;
  filename: string;
  mimeType: "application/pdf";
  sizeBytes: number;
  downloadUrl: string;
  editorUrl: string;
  publicUrl: string | null;
  base64?: string;
}

const MAX_INLINE_BASE64_BYTES = 2_500_000;

export async function listResumesForMcp(userId: string): Promise<
  ServiceResult<{ count: number; maxResumes: number; resumes: ResumeSummary[] }>
> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, updated_at, is_public, slug, data")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(RESUME_LIMITS.PRO_MAX_RESUMES);

  if (error) return { ok: false, error: "Failed to list resumes" };

  const resumes = data.map((row) => buildSummary(row));
  return { ok: true, data: { count: resumes.length, maxResumes: RESUME_LIMITS.PRO_MAX_RESUMES, resumes } };
}

export async function getResumeForMcp(
  userId: string,
  resumeId: string,
  format: "json" | "yaml" = "json",
): Promise<ServiceResult<ResumeDetailReport>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, is_public, slug, data")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };

  const safeResume = stripSensitiveResumeMetadata(hydrateRow(data));
  const isPublic = Boolean(data.is_public);
  const slug = typeof data.slug === "string" ? data.slug : null;
  const { editorUrl, publicUrl } = buildUrls(resumeId, isPublic, slug);
  const serialized =
    format === "yaml"
      ? serializeResumeToDeclarativeYaml(safeResume)
      : serializeResumeToJson(safeResume);

  return {
    ok: true,
    data: {
      resumeId,
      title: safeResume.title,
      isPublic,
      slug,
      publicUrl,
      editorUrl,
      readiness: computeResumeReadiness(safeResume),
      format,
      serialized,
      resume: safeResume,
    },
  };
}

export async function createResumeForMcp(
  userId: string,
  input: McpCreateResumeInput,
): Promise<ServiceResult<ResumeSummary>> {
  const admin = createAdminClient();
  const quota = await ensureResumeQuota(admin, userId);
  if (!quota.ok) return quota;

  const built = buildCreateResumePayload(input);
  if (!built.ok) return { ok: false, error: built.error };

  const isPublic = Boolean(input.isPublic);
  const slugResult = await resolveTargetSlug(admin, isPublic, input.customSlug, null);
  if (!slugResult.ok) return slugResult;
  const slug = slugResult.data;

  const { data: created, error: insertError } = await admin
    .from("resumes")
    .insert({
      user_id: userId,
      title: built.payload.title,
      data: built.payload.data,
      is_public: isPublic,
      ...(slug ? { slug } : {}),
    })
    .select("id, title, updated_at, is_public, slug, data")
    .single();

  if (insertError) {
    return {
      ok: false,
      error: insertError.code === "23505" ? "This share link is already taken" : "Failed to create resume",
    };
  }

  revalidatePath("/dashboard");
  if (isPublic && slug) revalidatePath(`/p/${slug}`);
  return { ok: true, data: buildSummary(created) };
}

export async function updateResumeForMcp(
  userId: string,
  input: McpUpdateResumeInput,
): Promise<ServiceResult<ResumeSummary>> {
  const admin = createAdminClient();
  const { data: existing, error: fetchError } = await admin
    .from("resumes")
    .select("id, title, is_public, slug, data")
    .eq("id", input.resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { ok: false, error: "Resume not found" };

  const built = buildUpdateResumePayload(hydrateRow(existing), existing.data, input);
  if (!built.ok) return { ok: false, error: built.error };

  const { data: updated, error: updateError } = await admin
    .from("resumes")
    .update({ title: built.payload.title, data: built.payload.data })
    .eq("id", input.resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select("id, title, updated_at, is_public, slug, data")
    .single();

  if (updateError) return { ok: false, error: "Failed to update resume" };

  revalidatePath("/dashboard");
  revalidatePath(`/editor/${input.resumeId}`);
  if (typeof updated.slug === "string") revalidatePath(`/p/${updated.slug}`);
  return { ok: true, data: buildSummary(updated) };
}

export async function checkReadinessForMcp(
  userId: string,
  resumeId: string,
): Promise<ServiceResult<ReadinessReport>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, is_public, slug, data")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };

  const hydrated = hydrateRow(data);
  const { editorUrl, publicUrl } = buildUrls(
    resumeId,
    Boolean(data.is_public),
    typeof data.slug === "string" ? data.slug : null,
  );
  return {
    ok: true,
    data: { resumeId, title: hydrated.title, readiness: computeResumeReadiness(hydrated), editorUrl, publicUrl },
  };
}

export async function publishResumeForMcp(
  userId: string,
  input: { resumeId: string; isPublic: boolean; customSlug?: string | undefined },
): Promise<ServiceResult<PublishReport>> {
  const admin = createAdminClient();
  const { data: existing, error: fetchError } = await admin
    .from("resumes")
    .select("id, title, slug")
    .eq("id", input.resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (fetchError) return { ok: false, error: "Resume not found" };

  const prevSlug = typeof existing.slug === "string" ? existing.slug : null;
  const slugResult = await resolveTargetSlug(
    admin,
    input.isPublic,
    input.customSlug,
    prevSlug,
    input.resumeId,
  );
  if (!slugResult.ok) return slugResult;
  const nextSlug = slugResult.data;

  const { error: updateError } = await admin
    .from("resumes")
    .update({ is_public: input.isPublic, slug: nextSlug })
    .eq("id", input.resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null);

  if (updateError) {
    return {
      ok: false,
      error:
        updateError.code === "23505"
          ? "This share link is already taken"
          : "Failed to update resume sharing settings",
    };
  }

  revalidatePath("/dashboard");
  if (prevSlug && prevSlug !== nextSlug) revalidatePath(`/p/${prevSlug}`);
  if (nextSlug) revalidatePath(`/p/${nextSlug}`);
  const { editorUrl, publicUrl } = buildUrls(input.resumeId, input.isPublic, nextSlug);
  return {
    ok: true,
    data: { resumeId: input.resumeId, title: String(existing.title), isPublic: input.isPublic, slug: nextSlug, publicUrl, editorUrl },
  };
}

export async function exportResumePdfForMcp(
  userId: string,
  resumeId: string,
  includeBase64 = false,
): Promise<ServiceResult<PdfExportReport>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, is_public, slug, data")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .single();

  if (error) return { ok: false, error: "Resume not found" };

  try {
    const hydrated = hydrateRow(data);
    const { buffer, filename } = await renderResumePdfBuffer(hydrated);
    const { editorUrl, publicUrl } = buildUrls(
      resumeId,
      Boolean(data.is_public),
      typeof data.slug === "string" ? data.slug : null,
    );
    const base64 =
      includeBase64 && buffer.length <= MAX_INLINE_BASE64_BYTES
        ? buffer.toString("base64")
        : undefined;

    return {
      ok: true,
      data: {
        resumeId,
        title: hydrated.title,
        filename,
        mimeType: "application/pdf",
        sizeBytes: buffer.length,
        downloadUrl: `${getAppUrl()}/api/v1/resumes/${resumeId}/pdf`,
        editorUrl,
        publicUrl,
        ...(base64 ? { base64 } : {}),
      },
    };
  } catch {
    return { ok: false, error: "Failed to render resume PDF" };
  }
}
