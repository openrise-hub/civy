import type * as React from "react";
import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import { ToastProvider } from "@/components/ui/toast";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AriaLiveRegion } from "@/components/AriaLiveRegion";
import { StudioTransitionProvider } from "@/components/navigation/StudioTransitionProvider";
import { getAppUrl } from "@/lib/edition";
import { pickMessages } from "@/lib/i18n-messages";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bricolageGrotesque = Bricolage_Grotesque({
  weight: ["500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-civy-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-civy-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    metadataBase: new URL(getAppUrl()),
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

async function resolveInitialTheme(): Promise<"light" | "dark" | "system"> {
  try {
    const cookieStore = await cookies();
    const cookieTheme = cookieStore.get("NEXT_THEME")?.value;
    if (cookieTheme === "light" || cookieTheme === "dark" || cookieTheme === "system") {
      return cookieTheme;
    }
  } catch {
    return "system";
  }
  return "system";
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.JSX.Element> {
  const locale = await getLocale();
  const messages = await getMessages();
  const rootMessages = pickMessages(messages, ["common"]);
  const initialTheme = await resolveInitialTheme();
  const dir = locale === "ar" ? "rtl" : "ltr";

  const scriptStr = `
    let theme = '${initialTheme}';
    if (theme === 'system') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.classList.add(theme);
  `;

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptStr }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${bricolageGrotesque.variable} ${plusJakartaSans.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider initialTheme={initialTheme}>
          <NextIntlClientProvider locale={locale} messages={rootMessages}>
            <ToastProvider>
              <StudioTransitionProvider>{children}</StudioTransitionProvider>
              <AriaLiveRegion />
            </ToastProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
