import type * as React from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { pickMessages } from "@/lib/i18n-messages";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const authMessages = pickMessages(messages, ["common", "auth", "landing", "resume", "templates"]);

  return (
    <NextIntlClientProvider locale={locale} messages={authMessages}>
      {children}
    </NextIntlClientProvider>
  );
}
