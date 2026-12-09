import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminEnv } from "./env";

function buildAdminClient() {
  const { url, secretKey } = getSupabaseAdminEnv();
  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export type AdminSupabaseClient = ReturnType<typeof buildAdminClient>;

export function createAdminClient(): AdminSupabaseClient {
  return buildAdminClient();
}
