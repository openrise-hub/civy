import type * as React from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { UserProvider } from "@/contexts/UserContext";
import { SandboxEditorClient } from "./SandboxEditorClient";

export const metadata: Metadata = {
  title: "Try Civy Live Editor - civy.live",
  description:
    "Edit your resume with a real-time PDF preview, switch templates, and export PDF or Word files directly in your browser without creating an account.",
};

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
