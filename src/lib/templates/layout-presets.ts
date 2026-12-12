import type { PageSize, TemplateConfig } from "@/types/template";

export type DensityPreset = "compact" | "balanced" | "spacious";

export const RESUME_FONT_OPTIONS = [
  { value: "Inter", label: "Inter" },
  { value: "Helvetica", label: "Helvetica" },
  { value: "Georgia", label: "Georgia" },
  { value: "Times New Roman", label: "Times Serif" },
] as const;

export const DENSITY_PRESETS: Record<
  DensityPreset,
  {
    label: string;
    margin: string;
    lineSpacing: string;
    bodySize: string;
    sectionAbove: string;
    entryGap: string;
  }
> = {
  compact: {
    label: "Compact",
    margin: "1.1cm",
    lineSpacing: "0.42em",
    bodySize: "9.2pt",
    sectionAbove: "0.32cm",
    entryGap: "0.14cm",
  },
  balanced: {
    label: "Balanced",
    margin: "1.6cm",
    lineSpacing: "0.55em",
    bodySize: "10pt",
    sectionAbove: "0.48cm",
    entryGap: "0.22cm",
  },
  spacious: {
    label: "Spacious",
    margin: "2.0cm",
    lineSpacing: "0.68em",
    bodySize: "10.5pt",
    sectionAbove: "0.62cm",
    entryGap: "0.3cm",
  },
};

export function detectDensityPreset(config: TemplateConfig): DensityPreset {
  const marginNum = Number.parseFloat(config.page.topMargin);
  if (!Number.isNaN(marginNum) && marginNum <= 1.25) return "compact";
  if (!Number.isNaN(marginNum) && marginNum >= 1.85) return "spacious";
  return "balanced";
}

export function applyDensityOverride(
  base: TemplateConfig,
  current: Partial<TemplateConfig> | undefined,
  density: DensityPreset,
): Partial<TemplateConfig> {
  const preset = DENSITY_PRESETS[density];
  return {
    ...current,
    page: {
      ...base.page,
      ...current?.page,
      topMargin: preset.margin,
      bottomMargin: preset.margin,
      leftMargin: preset.margin,
      rightMargin: preset.margin,
    },
    typography: {
      ...base.typography,
      ...current?.typography,
      lineSpacing: preset.lineSpacing,
      fontSize: {
        ...base.typography.fontSize,
        ...current?.typography?.fontSize,
        body: preset.bodySize,
      },
    },
    sectionTitles: {
      ...base.sectionTitles,
      ...current?.sectionTitles,
      spaceAbove: preset.sectionAbove,
    },
    sections: {
      ...base.sections,
      ...current?.sections,
      spaceBetweenRegularEntries: preset.entryGap,
      spaceBetweenTextBasedEntries: preset.entryGap,
    },
  };
}

export function applyFontOverride(
  base: TemplateConfig,
  current: Partial<TemplateConfig> | undefined,
  fontFamily: string,
): Partial<TemplateConfig> {
  return {
    ...current,
    typography: {
      ...base.typography,
      ...current?.typography,
      fontFamily: {
        body: fontFamily,
        name: fontFamily,
        headline: fontFamily,
        connections: fontFamily,
        sectionTitles: fontFamily,
      },
    },
  };
}

export function applyPageSizeOverride(
  base: TemplateConfig,
  current: Partial<TemplateConfig> | undefined,
  size: PageSize,
): Partial<TemplateConfig> {
  return {
    ...current,
    page: {
      ...base.page,
      ...current?.page,
      size,
    },
  };
}

export function sanitizePdfFilename(fullName: string, fallbackTitle?: string): string {
  let raw = fullName.trim();
  if (!raw) raw = fallbackTitle?.trim() ?? "";
  if (!raw) raw = "Resume";
  const cleaned = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  const base = cleaned.length > 0 ? cleaned.slice(0, 64) : "Resume";
  return base.toLowerCase().endsWith("resume") ? `${base}.pdf` : `${base}_Resume.pdf`;
}
