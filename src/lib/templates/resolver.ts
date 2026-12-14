import type { TemplateConfig } from "@/types/template";
import { getTemplateConfig } from "./registry";

function mergeOptional<T extends object>(base: T, override?: Partial<T>): T {
  return override ? { ...base, ...override } : base;
}

function mergeLayout(
  base?: TemplateConfig["layout"],
  override?: TemplateConfig["layout"],
): { layout: NonNullable<TemplateConfig["layout"]> } | Record<string, never> {
  if (!base && !override) return {};
  return {
    layout: {
      ...(base ?? { variant: "single-classic" as const }),
      ...(override ?? {}),
    },
  };
}

export function resolveTemplateConfig(
  templateName: string,
  overrides?: Partial<TemplateConfig>,
): TemplateConfig {
  const base = getTemplateConfig(templateName);
  if (!overrides) return base;

  return {
    theme: overrides.theme ?? base.theme,
    ...mergeLayout(base.layout, overrides.layout),
    page: mergeOptional(base.page, overrides.page),
    colors: mergeOptional(base.colors, overrides.colors),
    typography: overrides.typography
      ? {
          ...base.typography,
          ...overrides.typography,
          fontFamily: mergeOptional(base.typography.fontFamily, overrides.typography.fontFamily),
          fontSize: mergeOptional(base.typography.fontSize, overrides.typography.fontSize),
          smallCaps: mergeOptional(base.typography.smallCaps, overrides.typography.smallCaps),
          bold: mergeOptional(base.typography.bold, overrides.typography.bold),
        }
      : base.typography,
    links: mergeOptional(base.links, overrides.links),
    header: overrides.header
      ? {
          ...base.header,
          ...overrides.header,
          connections: mergeOptional(base.header.connections, overrides.header.connections),
        }
      : base.header,
    sectionTitles: mergeOptional(base.sectionTitles, overrides.sectionTitles),
    sections: mergeOptional(base.sections, overrides.sections),
    entries: overrides.entries
      ? {
          ...base.entries,
          ...overrides.entries,
          summary: mergeOptional(base.entries.summary, overrides.entries.summary),
          highlights: mergeOptional(base.entries.highlights, overrides.entries.highlights),
        }
      : base.entries,
    templates: overrides.templates
      ? {
          ...base.templates,
          ...overrides.templates,
          oneLineEntry: mergeOptional(base.templates.oneLineEntry, overrides.templates.oneLineEntry),
          educationEntry: mergeOptional(
            base.templates.educationEntry,
            overrides.templates.educationEntry,
          ),
          normalEntry: mergeOptional(base.templates.normalEntry, overrides.templates.normalEntry),
          experienceEntry: mergeOptional(
            base.templates.experienceEntry,
            overrides.templates.experienceEntry,
          ),
          publicationEntry: mergeOptional(
            base.templates.publicationEntry,
            overrides.templates.publicationEntry,
          ),
        }
      : base.templates,
  };
}
