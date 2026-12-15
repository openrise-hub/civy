import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getLocaleLabel, isSupportedLocale, parseAcceptLanguage, SUPPORTED_LOCALES, type Locale } from "@/lib/locales";

const MESSAGES_DIR = path.resolve(process.cwd(), "src/messages");

function loadCatalog(locale: Locale): Record<string, unknown> {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`);
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as Record<string, unknown>;
}

function flattenMessages(
  node: unknown,
  prefix = "",
  out: Record<string, string> = {},
): Record<string, string> {
  if (typeof node === "string") {
    out[prefix] = node;
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      flattenMessages(item, `${prefix}[${String(index)}]`, out);
    });
    return out;
  }
  if (node !== null && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      flattenMessages(value, nextPrefix, out);
    }
  }
  return out;
}

function extractPlaceholders(template: string): string[] {
  const found = new Set<string>();
  const pluralMatch = /\{([a-zA-Z0-9_]+),\s*plural,/.exec(template);
  if (pluralMatch?.[1]) {
    found.add(pluralMatch[1]);
    return [...found].sort();
  }
  const simpleMatches = template.matchAll(/\{([a-zA-Z0-9_]+)\}/g);
  for (const match of simpleMatches) {
    if (match[1]) found.add(match[1]);
  }
  return [...found].sort();
}

function extractTags(template: string): string[] {
  const tags: string[] = [];
  const matches = template.matchAll(/<\/?([a-zA-Z0-9_]+)>/g);
  for (const match of matches) {
    if (match[0]) tags.push(match[0]);
  }
  return tags.sort();
}

describe("i18n message catalogs", () => {
  const englishCatalog = loadCatalog("en");
  const englishFlat = flattenMessages(englishCatalog);
  const englishKeys = Object.keys(englishFlat).sort();

  it("canonical en.json has no empty strings or em dashes", () => {
    for (const key of englishKeys) {
      const val = englishFlat[key] ?? "";
      expect(val.trim().length, `empty string at en.${key}`).toBeGreaterThan(0);
      expect(val, `em dash in en.${key}`).not.toContain("\u2014");
    }
  });

  for (const locale of SUPPORTED_LOCALES.filter((item) => item !== "en")) {
    it(`${locale}.json matches en.json keys, placeholders, tags, and formatting rules`, () => {
      const catalog = loadCatalog(locale);
      const flat = flattenMessages(catalog);
      const keys = Object.keys(flat).sort();

      expect(keys).toEqual(englishKeys);

      for (const key of englishKeys) {
        const value = flat[key] ?? "";
        const sourceValue = englishFlat[key] ?? "";
        expect(value.trim().length, `empty value at ${locale}.${key}`).toBeGreaterThan(0);
        expect(value, `em dash at ${locale}.${key}`).not.toContain("\u2014");
        expect(extractPlaceholders(value), `placeholders mismatch at ${locale}.${key}`).toEqual(
          extractPlaceholders(sourceValue),
        );
        expect(extractTags(value), `tags mismatch at ${locale}.${key}`).toEqual(
          extractTags(sourceValue),
        );
      }
    });
  }
});

describe("parseAcceptLanguage & RTL helpers", () => {
  it("parses exact and regional language tags", () => {
    expect(parseAcceptLanguage("es")).toBe("es");
    expect(parseAcceptLanguage("es-MX")).toBe("es");
    expect(parseAcceptLanguage("pt-BR")).toBe("pt");
    expect(parseAcceptLanguage("zh-Hans-CN")).toBe("zh");
    expect(parseAcceptLanguage("AR-EG")).toBe("ar");
  });

  it("honors q-value weighting and skips unsupported tags", () => {
    expect(parseAcceptLanguage("fr-CA;q=0.7, es-419;q=0.9, en;q=0.8")).toBe("es");
    expect(parseAcceptLanguage("de-DE, it;q=0.9, bn;q=0.5")).toBe("bn");
    expect(parseAcceptLanguage("es;q=0, pt;q=0.8")).toBe("pt");
    expect(parseAcceptLanguage("es;q=0")).toBeUndefined();
    expect(parseAcceptLanguage("fr, es")).toBe("fr");
  });

  it("returns undefined for empty or unsupported headers", () => {
    expect(parseAcceptLanguage(null)).toBeUndefined();
    expect(parseAcceptLanguage(undefined)).toBeUndefined();
    expect(parseAcceptLanguage("")).toBeUndefined();
    expect(parseAcceptLanguage("de, ja")).toBeUndefined();
  });

  it("validates supported locales and labels", () => {
    for (const loc of SUPPORTED_LOCALES) {
      expect(isSupportedLocale(loc)).toBe(true);
      expect(getLocaleLabel(loc).trim().length).toBeGreaterThan(0);
    }
    expect(isSupportedLocale("de")).toBe(false);
    expect(getLocaleLabel("de")).toBe("English");
  });
});
