"use server";

import type { Provider, User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";
import { cancelSubscription, getProfile } from "@/lib/profile/actions";

const ALLOWED_OAUTH_PROVIDERS = new Set<Provider>(["google", "github", "discord", "slack"]);

function isAllowedOAuthProvider(value: string): value is Provider {
  return ALLOWED_OAUTH_PROVIDERS.has(value as Provider);
}

async function getOrigin(): Promise<string> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (origin) return origin;

  const headerOrigin = (await headers()).get("origin");
  if (headerOrigin) return headerOrigin;

  throw new Error(
    "NEXT_PUBLIC_SITE_URL is not set and no origin header was found. Set NEXT_PUBLIC_SITE_URL in your environment to enable OAuth and email flows.",
  );
}

export async function signInWithEmail(
  email: string,
  password: string,
  next?: string,
): Promise<{ error: string } | undefined> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect(sanitizeRedirectPath(next));
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
  next?: string,
): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const origin = await getOrigin();
  const safeNext = next ? sanitizeRedirectPath(next) : null;

  const params = new URLSearchParams({ source: "signup" });
  if (safeNext) params.set("next", safeNext);
  const emailRedirectTo = `${origin}/callback?${params.toString()}`;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName ?? email.split("@")[0] },
      emailRedirectTo,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      redirect("/login?tab=signin&message=already-registered");
    }
    return { error: error.message };
  }

  return { success: "Check your email to confirm your account." };
}

export async function signInWithOAuthProvider(
  provider: string,
  next?: string,
): Promise<{ error?: string; url?: string }> {
  if (!isAllowedOAuthProvider(provider)) {
    return { error: "Unsupported OAuth provider" };
  }

  const supabase = await createClient();
  const origin = await getOrigin();
  const safeNext = next ? sanitizeRedirectPath(next) : null;
  const redirectTo = safeNext
    ? `${origin}/callback?next=${encodeURIComponent(safeNext)}`
    : `${origin}/callback`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo },
  });

  if (error) return { error: error.message };
  if (data.url) return { url: data.url };
  return { error: "Failed to generate OAuth URL" };
}

export async function signOut(): Promise<never> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function resetPassword(email: string): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient();
  const origin = await getOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/callback?next=/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function updatePassword(
  newPassword: string,
): Promise<{ error?: string; success?: boolean }> {
  if (!newPassword || newPassword.length < 6) {
    return { error: "Password must be at least 6 characters" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function resendVerification(
  email: string,
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });

  if (error) {
    return { error: error.message };
  }

  return { success: true };
}

export async function deleteAccount(): Promise<{ error?: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  try {
    const { error: resumeError } = await auth.supabase
      .from("resumes")
      .update({ deleted_at: new Date().toISOString() })
      .eq("user_id", auth.user.id)
      .is("deleted_at", null);

    if (resumeError) {
      console.error("Failed to soft-delete user resumes during account deletion:", resumeError);
    }

    const profile = await getProfile();
    if (profile?.paypal_subscription_id) {
      const cancelResult = await cancelSubscription();
      if (cancelResult.error) {
        console.warn("Subscription cancellation warning during account deletion:", cancelResult.error);
      }
    }

    const adminSupabase = createAdminClient();
    const { error: profileError } = await adminSupabase
      .from("profiles")
      .update({
        is_premium: false,
        premium_tier: null,
        premium_until: null,
        paypal_subscription_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", auth.user.id);

    if (profileError) {
      console.error("Failed to clear profile during account deletion:", profileError);
    }

    const { error: deleteError } = await adminSupabase.auth.admin.deleteUser(auth.user.id);
    if (deleteError) {
      console.error("Failed to delete auth user:", deleteError);
      return { error: "Failed to delete account. Please contact support." };
    }

    await auth.supabase.auth.signOut();
  } catch (error) {
    console.error("Account deletion failed:", error);
    return { error: "An unexpected error occurred" };
  }

  redirect("/login");
}

export async function changeEmail(
  newEmail: string,
): Promise<{ error?: string; success?: boolean }> {
  const trimmed = newEmail.trim().toLowerCase();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { error: "Please enter a valid email address" };
  }

  const auth = await getAuthContext();
  if (!auth.ok) return { error: auth.error };

  const { error } = await auth.supabase.auth.updateUser({ email: trimmed });
  if (error) {
    return { error: error.message };
  }

  return { success: true };
}
