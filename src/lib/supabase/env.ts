export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

export interface SupabaseAdminEnv {
  url: string;
  secretKey: string;
}

function readRequiredEnv(name: string, value: string | undefined): string {
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getSupabasePublicEnv(): SupabasePublicEnv {
  return {
    url: readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    publishableKey: readRequiredEnv(
      "NEXT_PUBLISHABLE_SUPABASE_KEY",
      process.env.NEXT_PUBLISHABLE_SUPABASE_KEY,
    ),
  };
}

export function getSupabaseAdminEnv(): SupabaseAdminEnv {
  return {
    url: readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    secretKey: readRequiredEnv("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
  };
}
