"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  resendVerification,
  signInWithEmail,
  signInWithOAuthProvider,
  signUpWithEmail,
} from "@/lib/auth/actions";
import type { OAuthProvider } from "@/components/auth/OAuthProviderIcons";

export interface LoginActionsState {
  error: string | null;
  message: string | null;
  loading: boolean;
  resending: boolean;
  showResend: boolean;
  handleOAuth: (provider: OAuthProvider) => Promise<void>;
  handleEmailSignIn: (email: string, password: string) => Promise<void>;
  handleResendVerification: (email: string) => Promise<void>;
  handleEmailSignUp: (
    email: string,
    password: string,
    displayName: string,
    confirmPassword: string,
  ) => Promise<void>;
}

export function useLoginActions(
  next: string | undefined,
  initialError: string | null,
  initialMessage: string | null,
): LoginActionsState {
  const t = useTranslations("auth");
  const [error, setError] = useState<string | null>(initialError);
  const [message, setMessage] = useState<string | null>(initialMessage);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResend, setShowResend] = useState(false);

  const handleOAuth = async (provider: OAuthProvider): Promise<void> => {
    setLoading(true);
    setError(null);
    const result = await signInWithOAuthProvider(provider, next);
    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else if (result.url) {
      window.location.assign(result.url);
    }
  };

  const handleEmailSignIn = async (email: string, password: string): Promise<void> => {
    setLoading(true);
    setError(null);
    setMessage(null);
    const result = await signInWithEmail(email, password, next);
    if (result?.error) {
      setError(result.error);
      if (result.error.toLowerCase().includes("email not confirmed")) setShowResend(true);
      setLoading(false);
    }
  };

  const handleResendVerification = async (email: string): Promise<void> => {
    if (!email) return;
    setResending(true);
    setError(null);
    const result = await resendVerification(email);
    if (result.error) setError(result.error);
    else {
      setMessage(t("verificationResent"));
      setShowResend(false);
    }
    setResending(false);
  };

  const handleEmailSignUp = async (
    email: string,
    password: string,
    displayName: string,
    confirmPassword: string,
  ): Promise<void> => {
    setLoading(true);
    setError(null);
    setMessage(null);
    if (!displayName.trim()) {
      setError(t("fullNameRequired"));
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setError(t("passwordMismatch"));
      setLoading(false);
      return;
    }
    const result = await signUpWithEmail(email, password, displayName.trim(), next);
    if (result.error) setError(result.error);
    else if (result.success) setMessage(t("checkEmail"));
    setLoading(false);
  };

  return {
    error,
    message,
    loading,
    resending,
    showResend,
    handleOAuth,
    handleEmailSignIn,
    handleResendVerification,
    handleEmailSignUp,
  };
}
