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

interface LanguageCandidate {
  tag: Locale;
  quality: number;
  index: number;
}

function parseQuality(params: string[]): number {
  for (const param of params) {
    const trimmed = param.trim().toLowerCase();
    if (!trimmed.startsWith("q=")) continue;
    const parsed = Number(trimmed.slice(2));
    if (Number.isNaN(parsed) || parsed <= 0) return -1;
    return Math.min(1, parsed);
  }
  return 1;
}

function parseCandidate(entry: string, index: number): LanguageCandidate | null {
  const parts = entry.split(";");
  const rawTag = parts[0]?.trim().toLowerCase() ?? "";
  const primary = rawTag.split("-")[0] ?? "";
  if (!isSupportedLocale(primary)) return null;

  const quality = parseQuality(parts.slice(1));
  return quality > 0 ? { tag: primary, quality, index } : null;
}

export function parseAcceptLanguage(header: string | null | undefined): Locale | undefined {
  if (!header) return undefined;

  const candidates = header
    .split(",")
    .map((entry, index) => parseCandidate(entry, index))
    .filter((item): item is LanguageCandidate => item !== null)
    .sort((a, b) => (b.quality !== a.quality ? b.quality - a.quality : a.index - b.index));

  return candidates[0]?.tag;
}
