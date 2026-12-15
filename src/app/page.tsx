import type React from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { pickMessages } from "@/lib/i18n-messages";
import { LandingPage } from "@/components/landing/LandingPage";
import "@/components/landing/landing.css";

export default async function Home(): Promise<React.JSX.Element> {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const landingMessages = pickMessages(messages, ["common", "landing", "resume", "templates"]);

  return (
    <NextIntlClientProvider locale={locale} messages={landingMessages}>
      <div style={{ fontFamily: "var(--font-civy-sans), system-ui, sans-serif" }}>
        <LandingPage />
      </div>
    </NextIntlClientProvider>
  );
}
