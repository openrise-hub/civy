import { describe, expect, it } from "vitest";
import { resolveTemplateConfig } from "../resolver";
import {
  applyDensityOverride,
  applyFontOverride,
  applyPageSizeOverride,
  detectDensityPreset,
  sanitizePdfFilename,
} from "../layout-presets";

describe("layout presets and PDF filenames", () => {
  it("applies and detects spacing density overrides", () => {
    const base = resolveTemplateConfig("modern");
    const compactOverride = applyDensityOverride(base, undefined, "compact");
    const resolvedCompact = resolveTemplateConfig("modern", compactOverride);
    expect(detectDensityPreset(resolvedCompact)).toBe("compact");

    const spaciousOverride = applyDensityOverride(base, compactOverride, "spacious");
    const resolvedSpacious = resolveTemplateConfig("modern", spaciousOverride);
    expect(detectDensityPreset(resolvedSpacious)).toBe("spacious");
  });

  it("applies font family and paper size overrides cleanly", () => {
    const base = resolveTemplateConfig("classic");
    const withFont = applyFontOverride(base, undefined, "Georgia");
    const withPaper = applyPageSizeOverride(base, withFont, "us-letter");
    const resolved = resolveTemplateConfig("classic", withPaper);

    expect(resolved.typography.fontFamily.body).toBe("Georgia");
    expect(resolved.page.size).toBe("us-letter");
  });

  it("sanitizes candidate names into clean PDF filenames", () => {
    expect(sanitizePdfFilename("Clara Lindqvist")).toBe("Clara_Lindqvist_Resume.pdf");
    expect(sanitizePdfFilename("José García-López")).toBe("Jose_Garcia-Lopez_Resume.pdf");
    expect(sanitizePdfFilename("", "Frontend Resume")).toBe("Frontend_Resume.pdf");
    expect(sanitizePdfFilename("", "")).toBe("Resume.pdf");
  });
});
