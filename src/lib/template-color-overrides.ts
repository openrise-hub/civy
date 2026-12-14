import type { Resume } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import {
  clampColorToContrast,
  clampHslToContrast,
  clampSurfaceHexToContrast,
  compositeHexOver,
  hexToHsl,
  isDarkSurface,
  MIN_WCAG_AA,
  normalizeOpaqueHex,
  passesAllSurfaces,
  resolveTemplateSurfaces,
  type TemplateSurfaces,
} from "@/lib/color-contrast-engine";

export type ColorRole = "accent" | "text" | "page" | "sidebar";

export interface ColorRolePatch {
  role: ColorRole;
  hex: string;
}

function adaptInkForSurface(
  preferredHex: string,
  surfaces: readonly string[],
  minRatio = MIN_WCAG_AA,
): string {
  const safe = normalizeOpaqueHex(preferredHex);
  if (passesAllSurfaces(safe, surfaces, minRatio)) return safe;
  const primary = surfaces[0] ?? "#FFFFFF";
  const [h] = hexToHsl(safe);
  const targetL = isDarkSurface(primary) ? 0.94 : 0.18;
  return clampHslToContrast(h, 0.25, targetL, surfaces, minRatio).hex;
}

function buildEffectiveConfig(base: TemplateConfig, current?: Partial<TemplateConfig>): TemplateConfig {
  return {
    ...base,
    colors: { ...base.colors, ...(current?.colors ?? {}) },
    ...(base.layout || current?.layout
      ? { layout: { ...(base.layout ?? { variant: "single-classic" as const }), ...(current?.layout ?? {}) } }
      : {}),
  };
}

function applyAccentRole(
  eff: TemplateConfig,
  surfaces: TemplateSurfaces,
  current: Partial<TemplateConfig> | undefined,
  hex: string,
): Partial<TemplateConfig> {
  const pageAccent = clampColorToContrast(hex, [surfaces.pageBg], MIN_WCAG_AA).hex;
  const secondaryBg = surfaces.sidebarBg ?? surfaces.bannerBg;
  const layoutUpdate = secondaryBg
    ? {
        layout: {
          ...(eff.layout ?? { variant: "single-classic" as const }),
          accentBarColor: clampColorToContrast(hex, [secondaryBg], MIN_WCAG_AA).hex,
        },
      }
    : {};

  return {
    ...current,
    ...layoutUpdate,
    colors: {
      ...eff.colors,
      ...(current?.colors ?? {}),
      sectionTitles: pageAccent,
      headline: pageAccent,
      links: pageAccent,
    },
  };
}

function applyPageRole(
  eff: TemplateConfig,
  _surfaces: TemplateSurfaces,
  current: Partial<TemplateConfig> | undefined,
  hex: string,
): Partial<TemplateConfig> {
  const newPageBg = clampSurfaceHexToContrast(hex, MIN_WCAG_AA).hex;
  const badgeFill = isDarkSurface(newPageBg) ? "#ffffff24" : "#e5e7eb";
  const newBadgeSurface = compositeHexOver(badgeFill, newPageBg);
  const bodySurfaces = [newPageBg, newBadgeSurface];

  return {
    ...current,
    layout: {
      ...(eff.layout ?? { variant: "single-classic" as const }),
      pageBackground: newPageBg,
    },
    colors: {
      ...eff.colors,
      ...(current?.colors ?? {}),
      body: adaptInkForSurface(eff.colors.body, bodySurfaces),
      name: adaptInkForSurface(eff.colors.name, [newPageBg]),
      sectionTitles: clampColorToContrast(eff.colors.sectionTitles, [newPageBg]).hex,
      headline: clampColorToContrast(eff.colors.headline, [newPageBg]).hex,
      links: clampColorToContrast(eff.colors.links, [newPageBg]).hex,
      connections: adaptInkForSurface(eff.colors.connections, [newPageBg]),
    },
  };
}

function applySidebarRole(
  eff: TemplateConfig,
  _surfaces: TemplateSurfaces,
  current: Partial<TemplateConfig> | undefined,
  hex: string,
): Partial<TemplateConfig> {
  const newSidebarBg = clampSurfaceHexToContrast(hex, MIN_WCAG_AA).hex;
  const badgeFill = isDarkSurface(newSidebarBg) ? "#ffffff24" : "#e5e7eb";
  const newBadgeSurface = compositeHexOver(badgeFill, newSidebarBg);
  const curText = eff.layout?.sidebarTextColor ?? eff.colors.body;
  const curMuted = eff.layout?.sidebarMutedColor ?? eff.colors.connections;
  const curAccent = eff.layout?.accentBarColor ?? eff.colors.sectionTitles;

  return {
    ...current,
    layout: {
      ...(eff.layout ?? { variant: "sidebar-left" as const }),
      sidebarBackground: newSidebarBg,
      sidebarTextColor: adaptInkForSurface(curText, [newSidebarBg, newBadgeSurface]),
      sidebarMutedColor: adaptInkForSurface(curMuted, [newSidebarBg]),
      accentBarColor: clampColorToContrast(curAccent, [newSidebarBg]).hex,
    },
  };
}

export function applyAccessibleColorOverrides(
  base: TemplateConfig,
  current: Partial<TemplateConfig> | undefined,
  patch: ColorRolePatch,
): Partial<TemplateConfig> {
  const eff = buildEffectiveConfig(base, current);
  const surfaces = resolveTemplateSurfaces(eff);

  switch (patch.role) {
    case "accent":
      return applyAccentRole(eff, surfaces, current, patch.hex);
    case "text": {
      const nextText = clampColorToContrast(patch.hex, [surfaces.pageBg, surfaces.badgeSurfaceOnPage]).hex;
      return {
        ...current,
        colors: { ...eff.colors, ...(current?.colors ?? {}), body: nextText, name: nextText },
      };
    }
    case "page":
      return applyPageRole(eff, surfaces, current, patch.hex);
    case "sidebar":
      return applySidebarRole(eff, surfaces, current, patch.hex);
  }
}

export function resetColorOverrides(
  base: TemplateConfig,
  current: Partial<TemplateConfig> | undefined,
): Partial<TemplateConfig> | undefined {
  if (!current) return undefined;
  const next: Partial<TemplateConfig> = { ...current };
  delete next.colors;
  if (next.layout) {
    next.layout = {
      ...(base.layout ?? { variant: next.layout.variant }),
      variant: next.layout.variant,
    };
  }
  return next;
}

export function syncMetadataColors(
  resolved: TemplateConfig,
  prev: Resume["metadata"]["colors"],
): Resume["metadata"]["colors"] {
  const surfaces = resolveTemplateSurfaces(resolved);
  return {
    ...prev,
    background: surfaces.pageBg,
    text: normalizeOpaqueHex(resolved.colors.body, prev.text),
    accents: [normalizeOpaqueHex(resolved.colors.sectionTitles, prev.accents[0] ?? "#059669")],
  };
}
