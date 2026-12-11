"use client";

import type * as React from "react";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import {
  signInWithEmail,
  signUpWithEmail,
  resendVerification,
  signInWithOAuthProvider,
} from "@/lib/auth/actions";
import type { OAuthProvider } from "@/components/auth/OAuthProviderIcons";
import { OAuthProviderBar, SignInForm, SignUpForm } from "@/components/auth/LoginEmailForms";
import { LoginStudioShowcase } from "@/components/auth/LoginStudioShowcase";
import { CivyHorizontalLockup, CivyWordmark } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import "@/components/auth/login-studio.css";

interface LoginActionsState {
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

function useLoginActions(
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

function AuthModeSwitcher({
  activeTab,
  onChange,
}: {
  activeTab: "signin" | "signup";
  onChange: (nextTab: "signin" | "signup") => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <div className="civy-auth-tabs" role="tablist" aria-label="Authentication mode">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "signin"}
        data-active={activeTab === "signin"}
        className="civy-auth-tab"
        onClick={() => {
          onChange("signin");
        }}
      >
        {t("signIn")}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "signup"}
        data-active={activeTab === "signup"}
        className="civy-auth-tab"
        onClick={() => {
          onChange("signup");
        }}
      >
        {t("signUp")}
      </button>
    </div>
  );
}

function LoginWorkspace(): React.JSX.Element {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const tabParam = searchParams.get("tab");
  const messageParam = searchParams.get("message");
  const t = useTranslations("auth");

  const [activeTab, setActiveTab] = useState<"signin" | "signup">(
    tabParam === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const actions = useLoginActions(
    next,
    searchParams.get("error"),
    messageParam ? t(messageParam as "alreadyRegistered") : null,
  );

  return (
    <div className="civy-auth-shell">
      <div className="civy-auth-pane">
        <StudioTransitionLink href="/" className="civy-auth-brand-link" aria-label="Back to civy.live home">
          <ArrowLeft className="size-4 text-[#E5E3DB]" aria-hidden="true" />
          <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
        </StudioTransitionLink>

        <div className="civy-auth-form-wrap space-y-6">
          <div>
            <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
            <h1 className="civy-auth-title">{t("welcome")}</h1>
            <p className="civy-auth-subtitle">{t("signInToAccount")}</p>
          </div>

          {actions.error ? <div className="civy-auth-alert-error" role="alert">{actions.error}</div> : null}
          {actions.message ? <div className="civy-auth-alert-info" role="status">{actions.message}</div> : null}

          <OAuthProviderBar
            loading={actions.loading}
            onSelect={(provider) => {
              void actions.handleOAuth(provider);
            }}
          />

          <div className="civy-auth-divider">
            <span>{t("orContinueWithEmail")}</span>
          </div>

          <AuthModeSwitcher activeTab={activeTab} onChange={setActiveTab} />

          {activeTab === "signin" ? (
            <SignInForm
              email={email}
              password={password}
              loading={actions.loading}
              resending={actions.resending}
              showResend={actions.showResend}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onSubmit={(e) => {
                e.preventDefault();
                void actions.handleEmailSignIn(email, password);
              }}
              onResend={() => {
                void actions.handleResendVerification(email);
              }}
            />
          ) : (
            <SignUpForm
              displayName={displayName}
              email={email}
              password={password}
              confirmPassword={confirmPassword}
              loading={actions.loading}
              onDisplayNameChange={setDisplayName}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onConfirmPasswordChange={setConfirmPassword}
              onSubmit={(e) => {
                e.preventDefault();
                void actions.handleEmailSignUp(email, password, displayName, confirmPassword);
              }}
            />
          )}
        </div>

        <div>
          <CivyWordmark mode="ink" className="text-xs" />
        </div>
      </div>

      <LoginStudioShowcase liveName={displayName} liveEmail={email} />
    </div>
  );
}

function LoginFormFallback(): React.JSX.Element {
  const t = useTranslations("common");
  return (
    <div className="civy-auth-shell items-center justify-center">
      <div className="text-center text-sm text-[#E5E3DB]">{t("loading")}</div>
    </div>
  );
}

export default function LoginPage(): React.JSX.Element {
  return (
    <Suspense fallback={<LoginFormFallback />}>
      <LoginWorkspace />
    </Suspense>
  );
}
