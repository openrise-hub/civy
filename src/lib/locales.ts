export const SUPPORTED_LOCALES = [
  "en",
  "es",
  "fr",
  "pt",
  "ru",
  "zh",
  "hi",
  "ar",
  "bn",
] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
  ru: "Русский",
  zh: "中文",
  hi: "हिन्दी",
  ar: "العربية",
  bn: "বাংলা",
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function getLocaleLabel(locale: string | null | undefined): string {
  return isSupportedLocale(locale) ? LOCALE_LABELS[locale] : LOCALE_LABELS.en;
}
