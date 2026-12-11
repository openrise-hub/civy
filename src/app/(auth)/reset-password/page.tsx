"use client";

import type * as React from "react";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { resetPassword, updatePassword } from "@/lib/auth/actions";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { layerSrc, layerSrcSet } from "@/components/landing/layer-src";
import "@/components/auth/login-studio.css";

function UpdatePasswordForm({
  newPassword,
  confirmPassword,
  loading,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}: {
  newPassword: string;
  confirmPassword: string;
  loading: boolean;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="civy-auth-field">
        <label htmlFor="civy-reset-new">{t("newPassword")}</label>
        <input
          id="civy-reset-new"
          type="password"
          autoComplete="new-password"
          className="civy-auth-input"
          placeholder={t("passwordPlaceholder")}
          value={newPassword}
          onChange={(e) => {
            onNewPasswordChange(e.target.value);
          }}
          required
          minLength={6}
        />
      </div>
      <div className="civy-auth-field">
        <label htmlFor="civy-reset-confirm">{t("confirmPassword")}</label>
        <input
          id="civy-reset-confirm"
          type="password"
          autoComplete="new-password"
          className="civy-auth-input"
          placeholder={t("passwordPlaceholder")}
          value={confirmPassword}
          onChange={(e) => {
            onConfirmPasswordChange(e.target.value);
          }}
          required
          minLength={6}
        />
      </div>
      <button type="submit" className="civy-auth-submit" disabled={loading}>
        {loading ? t("saving") : t("resetPassword")}
      </button>
    </form>
  );
}

function RequestResetForm({
  email,
  loading,
  onEmailChange,
  onSubmit,
}: {
  email: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="civy-auth-field">
        <label htmlFor="civy-reset-email">{t("email")}</label>
        <input
          id="civy-reset-email"
          type="email"
          autoComplete="email"
          className="civy-auth-input"
          placeholder={t("emailPlaceholder")}
          value={email}
          onChange={(e) => {
            onEmailChange(e.target.value);
          }}
          required
        />
      </div>
      <button type="submit" className="civy-auth-submit" disabled={loading}>
        {loading ? t("sending") : t("sendResetLink")}
      </button>
    </form>
  );
}

function ResetPasswordForm(): React.JSX.Element {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations("auth");

  const isRecovered = searchParams.get("recovered") === "true";

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const result = await resetPassword(email);
    if (result.error) setError(result.error);
    else setMessage(t("passwordResetSent"));
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (newPassword !== confirmPassword) {
      setError(t("passwordMismatch"));
      setLoading(false);
      return;
    }

    const result = await updatePassword(newPassword);
    if (result.error) {
      setError(result.error);
    } else {
      setMessage(t("passwordResetSuccess"));
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    }
    setLoading(false);
  };

  return (
    <div className="relative z-10 w-full max-w-md rounded-xl border border-[#38474E]/70 bg-[#0B1215]/95 p-8 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#38474E]">
        <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
        <Link href="/login" className="civy-auth-text-link inline-flex items-center gap-1.5">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>{t("backToLogin")}</span>
        </Link>
      </div>

      <div>
        <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
        <h1 className="civy-auth-title text-3xl">{t("resetPassword")}</h1>
        <p className="civy-auth-subtitle">
          {isRecovered ? t("enterNewPassword") : t("resetPasswordDescription")}
        </p>
      </div>

      {error ? <div className="civy-auth-alert-error" role="alert">{error}</div> : null}
      {message ? <div className="civy-auth-alert-info" role="status">{message}</div> : null}

      {isRecovered ? (
        <UpdatePasswordForm
          newPassword={newPassword}
          confirmPassword={confirmPassword}
          loading={loading}
          onNewPasswordChange={setNewPassword}
          onConfirmPasswordChange={setConfirmPassword}
          onSubmit={(e) => {
            void handleUpdatePassword(e);
          }}
        />
      ) : (
        <RequestResetForm
          email={email}
          loading={loading}
          onEmailChange={setEmail}
          onSubmit={(e) => {
            void handleRequestReset(e);
          }}
        />
      )}
    </div>
  );
}

function ResetPasswordFallback(): React.JSX.Element {
  const t = useTranslations("common");
  return <div className="text-center text-sm text-[#E5E3DB]">{t("loading")}</div>;
}

export default function ResetPasswordPage(): React.JSX.Element {
  return (
    <div className="civy-reset-shell relative flex min-h-dvh items-center justify-center overflow-hidden p-6">
      <img
        src={layerSrc("s1-scene.webp")}
        srcSet={layerSrcSet("s1-scene.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-auth-backdrop-img"
      />
      <div className="civy-auth-backdrop-scrim" aria-hidden="true" />
      <Suspense fallback={<ResetPasswordFallback />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
