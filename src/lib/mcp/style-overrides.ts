import type { ResumeMetadata } from "@/types/resume";
import { getTemplateConfig } from "@/lib/templates/registry";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import {
  applyDensityOverride,
  applyFontOverride,
  applyPageSizeOverride,
} from "@/lib/templates/layout-presets";
import {
  applyAccessibleColorOverrides,
  syncMetadataColors,
  type ColorRole,
} from "@/lib/template-color-overrides";
import type { McpStyleInput } from "./schemas";

function applyStyleColors(
  template: string,
  overrideConfig: ResumeMetadata["templateConfig"],
  style: McpStyleInput,
): ResumeMetadata["templateConfig"] {
  const baseConfig = getTemplateConfig(template);
  let next = overrideConfig;
  const patches: [ColorRole, string | undefined][] = [
    ["page", style.pageColor],
    ["sidebar", style.sidebarColor],
    ["text", style.textColor],
    ["accent", style.accentColor],
  ];
  for (const [role, hex] of patches) {
    if (hex) next = applyAccessibleColorOverrides(baseConfig, next, { role, hex });
  }
  return next;
}

function applyLayoutPresetOverrides(
  template: string,
  prevConfig: ResumeMetadata["templateConfig"],
  style: McpStyleInput,
): ResumeMetadata["templateConfig"] {
  const baseConfig = getTemplateConfig(template);
  let next = prevConfig;
  if (style.density) next = applyDensityOverride(baseConfig, next, style.density);
  if (style.fontFamily) next = applyFontOverride(baseConfig, next, style.fontFamily);
  if (style.pageSize) next = applyPageSizeOverride(baseConfig, next, style.pageSize);
  return applyStyleColors(template, next, style);
}

export function applyStyleToMetadata(
  prev: ResumeMetadata,
  style?: McpStyleInput,
): ResumeMetadata {
  if (!style) return prev;

  const template = style.template ?? prev.template;
  const switched = Boolean(style.template && style.template !== prev.template);
  const overrideConfig = applyLayoutPresetOverrides(
    template,
    switched ? undefined : prev.templateConfig,
    style,
  );
  const resolved = resolveTemplateConfig(template, overrideConfig);
  const colors = syncMetadataColors(resolved, prev.colors);

  return {
    ...prev,
    template,
    ...(overrideConfig ? { templateConfig: overrideConfig } : {}),
    typography: {
      fontFamily: style.fontFamily ? style.fontFamily.toLowerCase() : prev.typography.fontFamily,
      fontSize: style.fontSize ?? prev.typography.fontSize,
    },
    colors,
  };
}
