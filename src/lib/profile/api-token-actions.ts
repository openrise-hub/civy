"use server";

import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePersonalToken } from "@/lib/api/personal-token";

export interface ApiTokenStatus {
  hasToken: boolean;
  preview: string | null;
  createdAt: string | null;
}

interface TokenAppMeta {
  civy_api_token_hash?: unknown;
  civy_api_token_preview?: unknown;
  civy_api_token_created_at?: unknown;
}

export async function getApiTokenStatus(): Promise<ApiTokenStatus> {
  const auth = await getAuthContext();
  if (!auth.ok) return { hasToken: false, preview: null, createdAt: null };

  const meta = auth.user.app_metadata as TokenAppMeta;
  const hasToken = typeof meta.civy_api_token_hash === "string" && meta.civy_api_token_hash.length === 64;
  return {
    hasToken,
    preview: typeof meta.civy_api_token_preview === "string" ? meta.civy_api_token_preview : null,
    createdAt: typeof meta.civy_api_token_created_at === "string" ? meta.civy_api_token_created_at : null,
  };
}

export async function rotateApiTokenAction(): Promise<
  { ok: true; token: string; preview: string; createdAt: string } | { ok: false; error: string }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const generated = generatePersonalToken(auth.user.id);
  const createdAt = new Date().toISOString();
  const admin = createAdminClient();

  const { error } = await admin.auth.admin.updateUserById(auth.user.id, {
    app_metadata: {
      ...auth.user.app_metadata,
      civy_api_token_hash: generated.hash,
      civy_api_token_preview: generated.preview,
      civy_api_token_created_at: createdAt,
    },
  });

  if (error) {
    console.error("Failed to rotate API token:", error.message);
    return { ok: false, error: "Failed to generate API token" };
  }

  return { ok: true, token: generated.token, preview: generated.preview, createdAt };
}

export async function revokeApiTokenAction(): Promise<{ ok: boolean; error?: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(auth.user.id, {
    app_metadata: {
      ...auth.user.app_metadata,
      civy_api_token_hash: null,
      civy_api_token_preview: null,
      civy_api_token_created_at: null,
    },
  });

  if (error) {
    console.error("Failed to revoke API token:", error.message);
    return { ok: false, error: "Failed to revoke API token" };
  }

  return { ok: true };
}
