"use client";

import type * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { OAUTH_PROVIDERS, type OAuthProvider } from "@/components/auth/OAuthProviderIcons";

export function OAuthProviderBar({
  loading,
  onSelect,
}: {
  loading: boolean;
  onSelect: (provider: OAuthProvider) => void;
}): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <div className="civy-oauth-grid">
      {OAUTH_PROVIDERS.map((provider) => (
        <button
          key={provider.id}
          type="button"
          onClick={() => {
            onSelect(provider.id);
          }}
          disabled={loading}
          aria-label={t("signInWith", { provider: provider.name })}
          className="civy-oauth-btn group"
        >
          {provider.icon}
        </button>
      ))}
    </div>
  );
}

export interface SignInFormProps {
  email: string;
  password: string;
  loading: boolean;
  resending: boolean;
  showResend: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  onResend: () => void;
}

export function SignInForm({
  email,
  password,
  loading,
  resending,
  showResend,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onResend,
}: SignInFormProps): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="civy-auth-field">
        <label htmlFor="civy-signin-email">{t("email")}</label>
        <input
          id="civy-signin-email"
          name="email"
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
      <div className="civy-auth-field">
        <label htmlFor="civy-signin-password">{t("password")}</label>
        <input
          id="civy-signin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="civy-auth-input"
          placeholder={t("passwordPlaceholder")}
          value={password}
          onChange={(e) => {
            onPasswordChange(e.target.value);
          }}
          required
        />
      </div>
      <button type="submit" className="civy-auth-submit" disabled={loading}>
        {loading ? t("signingIn") : t("signIn")}
      </button>
      <div className="flex items-center justify-between pt-0.5">
        <Link href="/reset-password" className="civy-auth-text-link">
          {t("forgotPassword")}
        </Link>
        {showResend ? (
          <button
            type="button"
            className="civy-auth-text-link"
            onClick={onResend}
            disabled={resending}
          >
            {resending ? t("sending") : t("resendVerification")}
          </button>
        ) : null}
      </div>
    </form>
  );
}

export interface SignUpFormProps {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  loading: boolean;
  onDisplayNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}

export function SignUpForm({
  displayName,
  email,
  password,
  confirmPassword,
  loading,
  onDisplayNameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}: SignUpFormProps): React.JSX.Element {
  const t = useTranslations("auth");
  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="civy-auth-field">
        <label htmlFor="civy-signup-name">{t("fullName")}</label>
        <input
          id="civy-signup-name"
          name="name"
          type="text"
          autoComplete="name"
          className="civy-auth-input"
          placeholder={t("fullNamePlaceholder")}
          value={displayName}
          onChange={(e) => {
            onDisplayNameChange(e.target.value);
          }}
          required
        />
      </div>
      <div className="civy-auth-field">
        <label htmlFor="civy-signup-email">{t("email")}</label>
        <input
          id="civy-signup-email"
          name="email"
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="civy-auth-field">
          <label htmlFor="civy-signup-password">{t("password")}</label>
          <input
            id="civy-signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="civy-auth-input"
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => {
              onPasswordChange(e.target.value);
            }}
            required
            minLength={6}
          />
        </div>
        <div className="civy-auth-field">
          <label htmlFor="civy-signup-confirm">{t("confirmPassword")}</label>
          <input
            id="civy-signup-confirm"
            name="confirmPassword"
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
      </div>
      <button type="submit" className="civy-auth-submit" disabled={loading}>
        {loading ? t("creatingAccount") : t("signUp")}
      </button>
    </form>
  );
}
