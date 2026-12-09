import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type AuthContextResult =
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; error: "Not authenticated" };

export async function getAuthContext(): Promise<AuthContextResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Not authenticated" };
  }

  return { ok: true, supabase, user };
}
