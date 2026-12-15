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

const OG_LOCALE_MAP: Record<string, string> = {
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
  pt: "pt_BR",
  ru: "ru_RU",
  zh: "zh_CN",
  hi: "hi_IN",
  ar: "ar_AR",
  bn: "bn_BD",
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("common")]);
  const title = t("metaTitle");
  const description = t("metaDescription");
  const ogLocale = OG_LOCALE_MAP[locale] ?? "en_US";

  return {
    metadataBase: new URL(getAppUrl()),
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "civy.live",
      url: "/",
      locale: ogLocale,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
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
