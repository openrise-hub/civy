"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/auth/session";
import { trackEvent } from "@/lib/analytics/actions";
import type { Resume, Section, TagsItem } from "@/types/resume";
import { createResumeId, isUuid, validateVanitySlug } from "./defaults";
import { checkResumeQuota, cloneJsonData, formatResumeValidationError } from "./queries";
import { saveResumeUpdatesSchema } from "./resume-schema";
import type { CreateResumeOutcome } from "./actions";

export async function importResumeAction(draft: {
  title: string;
  data: unknown;
}): Promise<CreateResumeOutcome> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, code: "AUTH_REQUIRED", error: "Unauthorized" };

  const parsed = saveResumeUpdatesSchema.safeParse({
    title: draft.title.trim() || "Imported Resume",
    data: draft.data,
  });
  if (!parsed.success || !parsed.data.data) {
    const firstError = parsed.success
      ? "Invalid resume payload"
      : formatResumeValidationError(parsed.error.issues);
    return { ok: false, code: "ERROR", error: firstError };
  }

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.allowed) {
    return { ok: false, code: "LIMIT_REACHED", error: quota.error };
  }

  const { data, error } = await auth.supabase
    .from("resumes")
    .insert({
      user_id: auth.user.id,
      title: parsed.data.title ?? "Imported Resume",
      data: parsed.data.data,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to import resume:", error.message);
    return { ok: false, code: "ERROR", error: "Failed to import resume" };
  }

  const newId = String(data.id);
  void trackEvent("create", newId, { source: "import" });
  revalidatePath("/dashboard");
  return { ok: true, id: newId };
}

export async function updateCustomSlug(
  id: string,
  rawSlug: string,
): Promise<{ slug: string | null; error?: string }> {
  if (!isUuid(id)) return { slug: null, error: "Invalid resume ID" };

  const validation = validateVanitySlug(rawSlug);
  if (!validation.ok) return { slug: null, error: validation.error };

  const auth = await getAuthContext();
  if (!auth.ok) return { slug: null, error: auth.error };

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("resumes")
    .select("id")
    .eq("slug", validation.slug)
    .neq("id", id)
    .maybeSingle();

  if (existing) {
    return { slug: null, error: "This link is already taken" };
  }

  const { error } = await auth.supabase
    .from("resumes")
    .update({ slug: validation.slug })
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    if (error.code === "23505") {
      return { slug: null, error: "This link is already taken" };
    }
    return { slug: null, error: "Failed to update link" };
  }

  revalidatePath("/dashboard");
  return { slug: validation.slug };
}

function appendKeywordsToSections(sections: Section[], keywords: string[]): Section[] {
  const clean = keywords.map((k) => k.trim()).filter(Boolean);
  if (clean.length === 0) return sections;

  const skillIndex = sections.findIndex(
    (s) => /skill|tech|competenc|tool/i.test(s.title) || s.content.items.some((i) => i.type === "tags"),
  );

  if (skillIndex === -1) {
    const newSection: Section = {
      id: createResumeId(),
      title: "Skills",
      visible: true,
      content: {
        id: createResumeId(),
        layout: "list",
        items: [{ id: createResumeId(), visible: true, type: "tags", value: { items: clean.slice(0, 50), display: "pill" } }],
      },
    };
    return [...sections, newSection];
  }

  return sections.map((sec, idx) => {
    if (idx !== skillIndex) return sec;
    const tagIdx = sec.content.items.findIndex((i): i is TagsItem => i.type === "tags");
    if (tagIdx === -1) {
      const added: TagsItem = { id: createResumeId(), visible: true, type: "tags", value: { items: clean.slice(0, 50), display: "pill" } };
      return { ...sec, content: { ...sec.content, items: [...sec.content.items, added] } };
    }
    return {
      ...sec,
      content: {
        ...sec.content,
        items: sec.content.items.map((item, i) => {
          if (i !== tagIdx || item.type !== "tags") return item;
          const lower = new Set(item.value.items.map((v) => v.toLowerCase()));
          const merged = [...item.value.items, ...clean.filter((k) => !lower.has(k.toLowerCase()))].slice(0, 50);
          return { ...item, value: { ...item.value, items: merged } };
        }),
      },
    };
  });
}

export async function duplicateAndTailorResume(input: {
  sourceId: string;
  targetTitle: string;
  extraSkills?: string[];
}): Promise<CreateResumeOutcome> {
  if (!isUuid(input.sourceId)) {
    return { ok: false, code: "ERROR", error: "Invalid resume ID" };
  }
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, code: "AUTH_REQUIRED", error: "Unauthorized" };

  const quota = await checkResumeQuota(auth.supabase, auth.user.id, 1);
  if (!quota.allowed) {
    return { ok: false, code: "LIMIT_REACHED", error: quota.error };
  }

  const { data: source, error: fetchError } = await auth.supabase
    .from("resumes")
    .select("title, data")
    .eq("id", input.sourceId)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();

  if (fetchError) {
    return { ok: false, code: "ERROR", error: "Source resume not found" };
  }

  const cloned = cloneJsonData(source.data) as {
    metadata?: Resume["metadata"];
    personal?: Resume["personal"];
    sections?: Section[];
  };
  const nextData = {
    ...cloned,
    sections: appendKeywordsToSections(cloned.sections ?? [], input.extraSkills ?? []),
  };

  const title = (input.targetTitle.trim() || `${String(source.title)} (Tailored)`).slice(0, 100);
  const { data: created, error: insertError } = await auth.supabase
    .from("resumes")
    .insert({ user_id: auth.user.id, title, data: nextData })
    .select("id")
    .single();

  if (insertError) {
    console.error("Failed to tailor copy:", insertError.message);
    return { ok: false, code: "ERROR", error: "Failed to create tailored copy" };
  }

  const newId = String(created.id);
  void trackEvent("duplicate", newId, { sourceId: input.sourceId, tailored: true });
  revalidatePath("/dashboard");
  return { ok: true, id: newId };
}
