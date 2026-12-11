import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { getProfile } from "@/lib/profile/actions";
import { isSupportedLocale, type Locale } from "@/lib/locales";

function hasSupabaseAuthCookie(allCookies: readonly { name: string }[]): boolean {
  return allCookies.some(
    (cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"),
  );
}

async function resolveLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value;
    if (isSupportedLocale(cookieLocale)) {
      return cookieLocale;
    }

    if (hasSupabaseAuthCookie(cookieStore.getAll())) {
      const profile = await getProfile();
      if (isSupportedLocale(profile?.locale)) {
        return profile.locale;
      }
    }

    const acceptLanguage = (await headers()).get("accept-language");
    if (acceptLanguage) {
      const preferred = acceptLanguage
        .split(",")
        .map((entry) => entry.split(";")[0]?.trim().split("-")[0])
        .find((lang): lang is Locale => isSupportedLocale(lang));
      if (preferred) return preferred;
    }
  } catch (error) {
    console.warn("Falling back to default locale:", error);
  }
  return "en";
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  const messagesModule = (await import(`./messages/${locale}.json`)) as {
    default: Record<string, unknown>;
  };

  return {
    locale,
    messages: messagesModule.default,
  };
});
