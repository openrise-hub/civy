import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { parsePersonalToken, verifyTokenSecret } from "@/lib/api/personal-token";
import { isCommunityEdition } from "@/lib/edition";

export type ProBearerAuthResult =
  | { ok: true; userId: string }
  | { ok: false; status: 401 | 403 };

export async function authenticateBearerUser(request: Request): Promise<string | null> {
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

export async function authenticateProBearerUser(request: Request): Promise<ProBearerAuthResult> {
  const userId = await authenticateBearerUser(request);
  if (!userId) return { ok: false, status: 401 };

  if (isCommunityEdition()) {
    return { ok: true, userId };
  }

  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select("is_premium")
    .eq("id", userId)
    .maybeSingle();

  if (error || profile?.is_premium !== true) {
    return { ok: false, status: 403 };
  }

  return { ok: true, userId };
}
