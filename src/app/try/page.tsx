import type * as React from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { UserProvider } from "@/contexts/UserContext";
import { SandboxEditorClient } from "./SandboxEditorClient";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sandbox");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function TrySandboxPage(): Promise<React.JSX.Element> {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <UserProvider user={null} profile={null} resumeCount={0}>
        <SandboxEditorClient />
      </UserProvider>
    </NextIntlClientProvider>
  );
}
