import { describe, expect, it } from "vitest";
import { getContrastRatio } from "@/lib/color-utils";
import { getTemplateConfig } from "@/lib/templates/registry";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import {
  clampColorToContrast,
  clampHslToContrast,
  clampSurfaceHexToContrast,
  compositeHexOver,
  getAccessibleSurfaceSwatches,
  getAccessibleSwatches,
  getSurfaceAdaptiveContrast,
  MIN_WCAG_AA,
  resolveTemplateSurfaces,
} from "../color-contrast-engine";
import {
  applyAccessibleColorOverrides,
  resetColorOverrides,
} from "../template-color-overrides";

describe("color-contrast-engine", () => {
  it("composites translucent badge backgrounds over dark sidebars accurately", () => {
    const composited = compositeHexOver("#ffffff24", "#1E1B4B");
    expect(composited).toBe("#3E3B64");
  });

  it("resolves all four template surfaces including composited badge backgrounds", () => {
    const creative = resolveTemplateSurfaces(getTemplateConfig("creative"));
    expect(creative.pageBg).toBe("#FFFFFF");
    expect(creative.sidebarBg).toBe("#1E1B4B");
    expect(creative.bannerBg).toBeNull();
    expect(creative.badgeSurfaceOnPage).toBe("#E5E7EB");
    expect(creative.badgeSurfaceOnSidebar).toBe("#3E3B64");

    const vanguard = resolveTemplateSurfaces(getTemplateConfig("vanguard-banner"));
    expect(vanguard.bannerBg).toBe("#0B1215");
    expect(vanguard.sidebarBg).toBeNull();

    const dark = resolveTemplateSurfaces(getTemplateConfig("dark"));
    expect(dark.pageBg).toBe("#0B1215");
    expect(dark.badgeSurfaceOnPage).toBe("#2D3336");
  });

  it("clamps unreadable hex candidates onto >= 4.5:1 WCAG AA boundary", () => {
    const yellowOnWhite = clampColorToContrast("#FFFF00", ["#FFFFFF"]);
    expect(yellowOnWhite.clamped).toBe(true);
    expect(yellowOnWhite.ratio).toBeGreaterThanOrEqual(MIN_WCAG_AA);

    const navyOnIndigo = clampColorToContrast("#1E1B4B", ["#1E1B4B", "#3E3B65"]);
    expect(navyOnIndigo.clamped).toBe(true);
    expect(navyOnIndigo.ratio).toBeGreaterThanOrEqual(MIN_WCAG_AA);

    const deepEmeraldOnWhite = clampColorToContrast("#047857", ["#FFFFFF"]);
    expect(deepEmeraldOnWhite.clamped).toBe(false);
    expect(getContrastRatio(deepEmeraldOnWhite.hex, "#FFFFFF")).toBeGreaterThanOrEqual(MIN_WCAG_AA);

    const lightEmeraldOnWhite = clampColorToContrast("#059669", ["#FFFFFF"]);
    expect(lightEmeraldOnWhite.clamped).toBe(true);
    expect(lightEmeraldOnWhite.ratio).toBeGreaterThanOrEqual(MIN_WCAG_AA);
  });

  it("clamps forbidden HSL coordinates to nearest passing lightness", () => {
    const res = clampHslToContrast(200, 0.85, 0.88, ["#FFFFFF", "#E5E7EB"], 4.5);
    expect(res.clamped).toBe(true);
    expect(getContrastRatio(res.hex, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(res.hex, "#E5E7EB")).toBeGreaterThanOrEqual(4.5);
  });

  it("generates curated swatches where every option meets >= 4.5:1 on target surfaces", () => {
    const lightSwatches = getAccessibleSwatches(["#FFFFFF", "#E5E7EB"], 4.5);
    expect(lightSwatches.length).toBeGreaterThanOrEqual(5);
    for (const swatch of lightSwatches) {
      expect(getContrastRatio(swatch, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(swatch, "#E5E7EB")).toBeGreaterThanOrEqual(4.5);
    }

    const darkSwatches = getAccessibleSwatches(["#1E1B4B", "#3E3B65"], 4.5);
    for (const swatch of darkSwatches) {
      expect(getContrastRatio(swatch, "#1E1B4B")).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(swatch, "#3E3B65")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("adapts ink colors automatically across page, sidebar, banner, and badge surfaces", () => {
    const baseCreative = getTemplateConfig("creative");

    const darkPageOverride = applyAccessibleColorOverrides(baseCreative, undefined, {
      role: "page",
      hex: "#0B1215",
    });
    const resolvedDarkPage = resolveTemplateConfig("creative", darkPageOverride);
    const darkSurfaces = resolveTemplateSurfaces(resolvedDarkPage);
    expect(getContrastRatio(resolvedDarkPage.colors.body, darkSurfaces.pageBg)).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(resolvedDarkPage.colors.body, darkSurfaces.badgeSurfaceOnPage),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(resolvedDarkPage.colors.sectionTitles, darkSurfaces.pageBg),
    ).toBeGreaterThanOrEqual(4.5);

    const lightSidebarOverride = applyAccessibleColorOverrides(baseCreative, darkPageOverride, {
      role: "sidebar",
      hex: "#F8FAFC",
    });
    const resolvedLightSidebar = resolveTemplateConfig("creative", lightSidebarOverride);
    const nextSurfaces = resolveTemplateSurfaces(resolvedLightSidebar);
    expect(
      getContrastRatio(resolvedLightSidebar.layout?.sidebarTextColor ?? "", "#F8FAFC"),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(
        resolvedLightSidebar.layout?.sidebarTextColor ?? "",
        nextSurfaces.badgeSurfaceOnSidebar ?? "#E5E7EB",
      ),
    ).toBeGreaterThanOrEqual(4.5);

    const accentOverride = applyAccessibleColorOverrides(baseCreative, undefined, {
      role: "accent",
      hex: "#FFFF00",
    });
    const resolvedAccent = resolveTemplateConfig("creative", accentOverride);
    expect(getContrastRatio(resolvedAccent.colors.sectionTitles, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(resolvedAccent.layout?.accentBarColor ?? "", "#1E1B4B"),
    ).toBeGreaterThanOrEqual(4.5);

    const cleared = resetColorOverrides(baseCreative, lightSidebarOverride);
    const resetResolved = resolveTemplateConfig("creative", cleared);
    expect(resetResolved.colors.body).toBe(baseCreative.colors.body);
    expect(resetResolved.layout?.sidebarBackground).toBe(baseCreative.layout?.sidebarBackground);
  });

  it("clamps muddy mid-gray surface backgrounds that fail adaptive badge contrast", () => {
    const midGray = clampSurfaceHexToContrast("#6B7280", MIN_WCAG_AA);
    expect(midGray.clamped).toBe(true);
    expect(getSurfaceAdaptiveContrast(midGray.hex)).toBeGreaterThanOrEqual(MIN_WCAG_AA);

    const surfaceSwatches = getAccessibleSurfaceSwatches(MIN_WCAG_AA);
    expect(surfaceSwatches.length).toBeGreaterThanOrEqual(8);
    for (const bg of surfaceSwatches) {
      expect(getSurfaceAdaptiveContrast(bg)).toBeGreaterThanOrEqual(MIN_WCAG_AA);
    }
  });
});
