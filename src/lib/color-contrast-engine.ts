import { getContrastRatio, getLuminance, hexToRgb } from "@/lib/color-utils";
import { getLayoutVariant } from "@/lib/templates/entry-layout";
import type { TemplateConfig } from "@/types/template";

export const MIN_WCAG_AA = 4.5;

export interface TemplateSurfaces {
  pageBg: string;
  sidebarBg: string | null;
  bannerBg: string | null;
  badgeSurfaceOnPage: string;
  badgeSurfaceOnSidebar: string | null;
}

export interface ClampedHslResult {
  h: number;
  s: number;
  l: number;
  hex: string;
  clamped: boolean;
  ratio: number;
}

export interface ClampedHexResult {
  hex: string;
  clamped: boolean;
  ratio: number;
}

const EDITORIAL_SWATCH_SEEDS = [
  "#0B1215", "#059669", "#2563EB", "#4F46E5", "#0F766E",
  "#881337", "#C24124", "#334155", "#166534", "#6B21A8",
] as const;

const SURFACE_SWATCH_SEEDS = [
  "#FFFFFF", "#F7F6F2", "#EEF5F1", "#F8FAFC", "#FAF7F2",
  "#1E1B4B", "#0F172A", "#0B1215", "#1E3A5F", "#064E3B",
] as const;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function toHexByte(channel: number): string {
  return Math.max(0, Math.min(255, Math.round(channel)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const sat = clampUnit(s);
  const lig = clampUnit(l);
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  const [rp, gp, bp] = resolveRgbSector(hue, c, x);
  return [Math.round((rp + m) * 255), Math.round((gp + m) * 255), Math.round((bp + m) * 255)];
}

function resolveRgbSector(hue: number, c: number, x: number): [number, number, number] {
  if (hue < 60) return [c, x, 0];
  if (hue < 120) return [x, c, 0];
  if (hue < 180) return [0, c, x];
  if (hue < 240) return [0, x, c];
  if (hue < 300) return [x, 0, c];
  return [c, 0, x];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) return [0, 0, l];
  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / delta + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;
  return [Math.round(h * 60), s, l];
}

export function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function hexToHsl(hex: string): [number, number, number] {
  const rgb = hexToRgb(hex);
  if (!rgb) return [160, 0.9, 0.3];
  return rgbToHsl(rgb[0], rgb[1], rgb[2]);
}

export function normalizeOpaqueHex(hex: string, fallback = "#0B1215"): string {
  const rgb = hexToRgb(hex.trim());
  if (!rgb) return fallback;
  return rgbToHex(rgb[0], rgb[1], rgb[2]);
}

export function compositeHexOver(fgHex: string, bgHex: string): string {
  const clean = fgHex.trim().replace(/^#/, "");
  const bgRgb = hexToRgb(bgHex) ?? [255, 255, 255];

  if (clean.length === 8 && /^[0-9a-fA-F]{8}$/.test(clean)) {
    const fr = Number.parseInt(clean.slice(0, 2), 16);
    const fg = Number.parseInt(clean.slice(2, 4), 16);
    const fb = Number.parseInt(clean.slice(4, 6), 16);
    const alpha = Number.parseInt(clean.slice(6, 8), 16) / 255;
    return rgbToHex(
      fr * alpha + bgRgb[0] * (1 - alpha),
      fg * alpha + bgRgb[1] * (1 - alpha),
      fb * alpha + bgRgb[2] * (1 - alpha),
    );
  }

  return normalizeOpaqueHex(fgHex, rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]));
}

export function isDarkSurface(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  return getLuminance(rgb[0], rgb[1], rgb[2]) <= 0.45;
}

function resolveBadgeSurface(containerBg: string): string {
  const fill = isDarkSurface(containerBg) ? "#ffffff24" : "#e5e7eb";
  return compositeHexOver(fill, containerBg);
}

function resolveSecondarySurfaceBg(
  config: TemplateConfig,
  variant: ReturnType<typeof getLayoutVariant>,
): { sidebarBg: string | null; bannerBg: string | null } {
  const sidebarBg =
    variant === "sidebar-left" || variant === "sidebar-right"
      ? normalizeOpaqueHex(config.layout?.sidebarBackground ?? "#F3F6F4", "#F3F6F4")
      : null;
  const bannerBg =
    variant === "banner-header"
      ? normalizeOpaqueHex(config.layout?.bannerBackground ?? "#0B1215", "#0B1215")
      : null;
  return { sidebarBg, bannerBg };
}

export function resolveTemplateSurfaces(config: TemplateConfig): TemplateSurfaces {
  const variant = getLayoutVariant(config);
  const defaultPage = config.theme === "dark" ? "#0B1215" : "#FFFFFF";
  const pageBg = normalizeOpaqueHex(config.layout?.pageBackground ?? defaultPage, "#FFFFFF");
  const { sidebarBg, bannerBg } = resolveSecondarySurfaceBg(config, variant);

  return {
    pageBg,
    sidebarBg,
    bannerBg,
    badgeSurfaceOnPage: resolveBadgeSurface(pageBg),
    badgeSurfaceOnSidebar: sidebarBg ? resolveBadgeSurface(sidebarBg) : null,
  };
}

export function minContrastAcrossSurfaces(fgHex: string, surfaces: readonly string[]): number {
  if (surfaces.length === 0) return 21;
  return Math.min(...surfaces.map((surface) => getContrastRatio(fgHex, surface)));
}

export function passesAllSurfaces(
  fgHex: string,
  surfaces: readonly string[],
  minRatio = MIN_WCAG_AA,
): boolean {
  return minContrastAcrossSurfaces(fgHex, surfaces) >= minRatio;
}

function searchPassingLightness(params: {
  h: number;
  s: number;
  targetL: number;
  direction: "darker" | "lighter";
  surfaces: readonly string[];
  minRatio: number;
}): number | null {
  const { h, s, targetL, direction, surfaces, minRatio } = params;
  const extreme = direction === "darker" ? 0 : 1;
  if (!passesAllSurfaces(hslToHex(h, s, extreme), surfaces, minRatio)) return null;

  let lo = direction === "darker" ? 0 : targetL;
  let hi = direction === "darker" ? targetL : 1;
  for (let i = 0; i < 18; i += 1) {
    const mid = (lo + hi) / 2;
    const passes = passesAllSurfaces(hslToHex(h, s, mid), surfaces, minRatio);
    if (direction === "darker") {
      if (passes) lo = mid;
      else hi = mid;
    } else if (passes) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return direction === "darker" ? lo : hi;
}

function pickNearestLightness(
  darkCandidate: number | null,
  lightCandidate: number | null,
  targetL: number,
): number | null {
  if (darkCandidate !== null && lightCandidate !== null) {
    return Math.abs(targetL - darkCandidate) <= Math.abs(lightCandidate - targetL)
      ? darkCandidate
      : lightCandidate;
  }
  return darkCandidate ?? lightCandidate;
}

export function clampHslToContrast(
  h: number,
  s: number,
  l: number,
  surfaces: readonly string[],
  minRatio = MIN_WCAG_AA,
): ClampedHslResult {
  const sat = clampUnit(s);
  const lig = clampUnit(l);
  const rawHex = hslToHex(h, sat, lig);
  const rawRatio = minContrastAcrossSurfaces(rawHex, surfaces);
  if (rawRatio >= minRatio) {
    return { h, s: sat, l: lig, hex: rawHex, clamped: false, ratio: rawRatio };
  }

  const darker = searchPassingLightness({ h, s: sat, targetL: lig, direction: "darker", surfaces, minRatio });
  const lighter = searchPassingLightness({ h, s: sat, targetL: lig, direction: "lighter", surfaces, minRatio });
  const snappedL = pickNearestLightness(darker, lighter, lig);

  if (snappedL !== null) {
    const hex = hslToHex(h, sat, snappedL);
    return {
      h,
      s: sat,
      l: snappedL,
      hex,
      clamped: true,
      ratio: minContrastAcrossSurfaces(hex, surfaces),
    };
  }

  const inkDark = "#0B1215";
  const inkLight = "#F8FAFC";
  const darkRatio = minContrastAcrossSurfaces(inkDark, surfaces);
  const lightRatio = minContrastAcrossSurfaces(inkLight, surfaces);
  const fallbackHex = lightRatio >= darkRatio ? inkLight : inkDark;
  const [fh, fs, fl] = hexToHsl(fallbackHex);
  return {
    h: fh,
    s: fs,
    l: fl,
    hex: fallbackHex,
    clamped: true,
    ratio: Math.max(darkRatio, lightRatio),
  };
}

export function clampColorToContrast(
  candidateHex: string,
  surfaces: readonly string[],
  minRatio = MIN_WCAG_AA,
): ClampedHexResult {
  const safe = normalizeOpaqueHex(candidateHex);
  const [h, s, l] = hexToHsl(safe);
  const res = clampHslToContrast(h, s, l, surfaces, minRatio);
  return { hex: res.hex, clamped: res.clamped || safe !== candidateHex.toUpperCase(), ratio: res.ratio };
}

export function getAccessibleSwatches(
  surfaces: readonly string[],
  minRatio = MIN_WCAG_AA,
): readonly string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const seed of EDITORIAL_SWATCH_SEEDS) {
    const clamped = clampColorToContrast(seed, surfaces, minRatio).hex;
    if (!seen.has(clamped)) {
      seen.add(clamped);
      out.push(clamped);
    }
  }
  return out;
}

export function getSurfaceAdaptiveContrast(bgHex: string): number {
  const dark = isDarkSurface(bgHex);
  const ink = dark ? "#F8FAFC" : "#0B1215";
  const badgeFill = dark ? "#ffffff24" : "#e5e7eb";
  const badgeBg = compositeHexOver(badgeFill, bgHex);
  return Math.min(getContrastRatio(ink, bgHex), getContrastRatio(ink, badgeBg));
}

export function clampSurfaceHslToContrast(
  h: number,
  s: number,
  l: number,
  minRatio = MIN_WCAG_AA,
): ClampedHslResult {
  const sat = clampUnit(s);
  const lig = clampUnit(l);
  const rawHex = hslToHex(h, sat, lig);
  const rawRatio = getSurfaceAdaptiveContrast(rawHex);
  if (rawRatio >= minRatio) {
    return { h, s: sat, l: lig, hex: rawHex, clamped: false, ratio: rawRatio };
  }

  let bestL = lig;
  let bestDist = Infinity;
  for (let i = 0; i <= 100; i += 1) {
    const candL = i / 100;
    if (getSurfaceAdaptiveContrast(hslToHex(h, sat, candL)) >= minRatio) {
      const dist = Math.abs(candL - lig);
      if (dist < bestDist) {
        bestDist = dist;
        bestL = candL;
      }
    }
  }
  const hex = hslToHex(h, sat, bestL);
  return {
    h,
    s: sat,
    l: bestL,
    hex,
    clamped: true,
    ratio: getSurfaceAdaptiveContrast(hex),
  };
}

export function clampSurfaceHexToContrast(
  candidateHex: string,
  minRatio = MIN_WCAG_AA,
): ClampedHexResult {
  const safe = normalizeOpaqueHex(candidateHex, "#FFFFFF");
  const [h, s, l] = hexToHsl(safe);
  const res = clampSurfaceHslToContrast(h, s, l, minRatio);
  return { hex: res.hex, clamped: res.clamped || safe !== candidateHex.toUpperCase(), ratio: res.ratio };
}

export function getAccessibleSurfaceSwatches(minRatio = MIN_WCAG_AA): readonly string[] {
  return SURFACE_SWATCH_SEEDS.filter((hex) => getSurfaceAdaptiveContrast(hex) >= minRatio);
}
