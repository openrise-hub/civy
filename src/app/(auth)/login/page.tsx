"use client";

import type * as React from "react";
import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import type { OAuthProvider } from "@/components/auth/OAuthProviderIcons";
import { OAuthProviderBar, SignInForm, SignUpForm } from "@/components/auth/LoginEmailForms";
import { LoginStudioShowcase } from "@/components/auth/LoginStudioShowcase";
import { PressroomColophonArt } from "@/components/auth/PressroomColophonArt";
import { useLoginActions, type LoginActionsState } from "@/components/auth/use-login-actions";
import { InteractivePaperGrid } from "@/components/landing/InteractivePaperGrid";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import "@/components/auth/login-studio.css";

function AuthModeSwitcher({
  activeTab,
  onChange,
}: {
  activeTab: "signin" | "signup";
  onChange: (nextTab: "signin" | "signup") => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <div className="civy-auth-tabs" role="tablist" aria-label={t("modeAria")}>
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

function LoginFooterBar(): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <footer className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2">
      <PressroomColophonArt />
      <nav aria-label={t("legalNavAria")} className="flex items-center gap-3 text-xs text-[#52626A]">
        <Link href="/privacy" className="transition-colors hover:text-[#0B1215]">
          {t("legalLinks.privacy")}
        </Link>
        <Link href="/terms" className="transition-colors hover:text-[#0B1215]">
          {t("legalLinks.terms")}
        </Link>
        <Link href="/refunds" className="transition-colors hover:text-[#0B1215]">
          {t("legalLinks.refunds")}
        </Link>
      </nav>
    </footer>
  );
}

function LoginCardHeading({
  error,
  message,
  loading,
  onOAuth,
}: {
  error: string | null;
  message: string | null;
  loading: boolean;
  onOAuth: (provider: OAuthProvider) => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <>
      <div>
        <h1 className="civy-auth-title">{t("welcome")}</h1>
        <p className="civy-auth-subtitle">{t("signInToAccount")}</p>
      </div>

      {error ? (
        <div className="civy-auth-alert-error" role="alert">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="civy-auth-alert-info" role="status">
          {message}
        </div>
      ) : null}

      <OAuthProviderBar loading={loading} onSelect={onOAuth} />

      <div className="civy-auth-divider">
        <span>{t("orContinueWithEmail")}</span>
      </div>
    </>
  );
}

function LoginCardBody({
  activeTab,
  onTabChange,
  email,
  password,
  displayName,
  confirmPassword,
  onEmailChange,
  onPasswordChange,
  onDisplayNameChange,
  onConfirmPasswordChange,
  actions,
}: {
  activeTab: "signin" | "signup";
  onTabChange: (tab: "signin" | "signup") => void;
  email: string;
  password: string;
  displayName: string;
  confirmPassword: string;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onDisplayNameChange: (v: string) => void;
  onConfirmPasswordChange: (v: string) => void;
  actions: LoginActionsState;
}): React.JSX.Element {
  return (
    <div className="civy-auth-form-wrap relative z-10">
      <div className="civy-auth-card">
        <div className="civy-auth-card-body space-y-4">
          <LoginCardHeading
            error={actions.error}
            message={actions.message}
            loading={actions.loading}
            onOAuth={(provider) => {
              void actions.handleOAuth(provider);
            }}
          />

          <AuthModeSwitcher activeTab={activeTab} onChange={onTabChange} />

          <div className="civy-auth-form-stage">
            {activeTab === "signin" ? (
              <SignInForm
                email={email}
                password={password}
                loading={actions.loading}
                resending={actions.resending}
                showResend={actions.showResend}
                onEmailChange={onEmailChange}
                onPasswordChange={onPasswordChange}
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
                onDisplayNameChange={onDisplayNameChange}
                onEmailChange={onEmailChange}
                onPasswordChange={onPasswordChange}
                onConfirmPasswordChange={onConfirmPasswordChange}
                onSubmit={(e) => {
                  e.preventDefault();
                  void actions.handleEmailSignUp(email, password, displayName, confirmPassword);
                }}
              />
            )}
          </div>
        </div>
      </div>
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

  const rawError = searchParams.get("error");
  const initialError = rawError === "auth_failed" ? t("errors.authFailed") : rawError;
  const actions = useLoginActions(
    next,
    initialError,
    messageParam ? t(messageParam as "alreadyRegistered") : null,
  );

  return (
    <div className="civy-auth-shell">
      <div className="civy-auth-pane">
        <InteractivePaperGrid />

        <StudioTransitionLink
          href="/"
          className="civy-auth-brand-link relative z-10"
          aria-label={t("backToHomeAria")}
        >
          <ArrowLeft className="size-4 text-[#38474E] rtl:rotate-180" aria-hidden="true" />
          <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" />
        </StudioTransitionLink>

        <LoginCardBody
          activeTab={activeTab}
          onTabChange={setActiveTab}
          email={email}
          password={password}
          displayName={displayName}
          confirmPassword={confirmPassword}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onDisplayNameChange={setDisplayName}
          onConfirmPasswordChange={setConfirmPassword}
          actions={actions}
        />

        <LoginFooterBar />
      </div>

      <LoginStudioShowcase activeTab={activeTab} liveName={displayName} liveEmail={email} />
    </div>
  );
}

function LoginFormFallback(): React.JSX.Element {
  const t = useTranslations("common");
  return (
    <div className="civy-auth-shell items-center justify-center">
      <div className="text-center text-sm text-[#52626A]">{t("loading")}</div>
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
