import type * as React from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { pickMessages } from "@/lib/i18n-messages";

export default async function PublicShareLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const shareMessages = pickMessages(messages, ["common", "resume", "publicShare"]);

  return (
    <NextIntlClientProvider locale={locale} messages={shareMessages}>
      {children}
    </NextIntlClientProvider>
  );
}
