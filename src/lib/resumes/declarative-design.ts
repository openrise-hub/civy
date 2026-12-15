import { ALL_TEMPLATES, type Template } from "@/constants/limits";
import { applyStyleToMetadata } from "@/lib/mcp/style-overrides";
import type { McpStyleInput } from "@/lib/mcp/schemas";
import type { ResumeMetadata } from "@/types/resume";

const TEMPLATE_SET = new Set<string>(ALL_TEMPLATES);
const DENSITY_SET = new Set(["compact", "balanced", "spacious"]);
const FONT_SIZE_SET = new Set(["sm", "md", "lg"]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const FONT_MAP: Record<string, "Inter" | "Helvetica" | "Georgia" | "Times New Roman"> = {
  inter: "Inter",
  helvetica: "Helvetica",
  georgia: "Georgia",
  "times new roman": "Times New Roman",
  times: "Times New Roman",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function pickHexColor(colors: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const val = readTrimmedString(colors[key]);
    if (HEX_COLOR_RE.test(val)) return val.toUpperCase();
  }
  return undefined;
}

function parseDesignTheme(design: Record<string, unknown>): Template | undefined {
  const rawTheme = readTrimmedString(design.theme).toLowerCase();
  return TEMPLATE_SET.has(rawTheme) ? (rawTheme as Template) : undefined;
}

function parseDesignPageSize(design: Record<string, unknown>): "us-letter" | "a4" | undefined {
  const pageObj = isRecord(design.page) ? design.page : undefined;
  const rawSize = (readTrimmedString(design.page_size) || readTrimmedString(pageObj?.size)).toLowerCase();
  if (rawSize === "a4") return "a4";
  if (rawSize === "us-letter" || rawSize === "letter" || rawSize === "us_letter") return "us-letter";
  return undefined;
}

function parseDesignFontFamily(
  design: Record<string, unknown>,
): "Inter" | "Helvetica" | "Georgia" | "Times New Roman" | undefined {
  const typo = isRecord(design.typography) ? design.typography : undefined;
  const rawFont = (
    readTrimmedString(design.font_family) ||
    readTrimmedString(design.font) ||
    readTrimmedString(typo?.font_family)
  ).toLowerCase();
  return FONT_MAP[rawFont];
}

function parseDesignScalarStyle(design: Record<string, unknown>): Partial<McpStyleInput> {
  const theme = parseDesignTheme(design);
  const pageSize = parseDesignPageSize(design);
  const fontFamily = parseDesignFontFamily(design);
  const rawDensity = readTrimmedString(design.density).toLowerCase();
  const rawFontSize = readTrimmedString(design.font_size).toLowerCase();

  return {
    ...(theme ? { template: theme } : {}),
    ...(pageSize ? { pageSize } : {}),
    ...(fontFamily ? { fontFamily } : {}),
    ...(DENSITY_SET.has(rawDensity) ? { density: rawDensity as McpStyleInput["density"] } : {}),
    ...(FONT_SIZE_SET.has(rawFontSize) ? { fontSize: rawFontSize as McpStyleInput["fontSize"] } : {}),
  };
}

function parseDesignColors(rawColors: unknown): Partial<McpStyleInput> {
  if (!isRecord(rawColors)) return {};
  const accentColor = pickHexColor(rawColors, ["accent", "section_titles", "name", "primary"]);
  const textColor = pickHexColor(rawColors, ["text", "body"]);
  const pageColor = pickHexColor(rawColors, ["page", "background"]);
  const sidebarColor = pickHexColor(rawColors, ["sidebar", "sidebar_background"]);

  return {
    ...(accentColor ? { accentColor } : {}),
    ...(textColor ? { textColor } : {}),
    ...(pageColor ? { pageColor } : {}),
    ...(sidebarColor ? { sidebarColor } : {}),
  };
}

export function parseDeclarativeYamlDesign(designRaw: unknown): McpStyleInput | undefined {
  if (!isRecord(designRaw)) return undefined;

  const style: McpStyleInput = {
    ...parseDesignScalarStyle(designRaw),
    ...parseDesignColors(designRaw.colors),
  };

  return Object.keys(style).length > 0 ? style : undefined;
}

export function applyDeclarativeDesignToMetadata(
  prev: ResumeMetadata,
  designRaw: unknown,
): ResumeMetadata {
  const style = parseDeclarativeYamlDesign(designRaw);
  return style ? applyStyleToMetadata(prev, style) : prev;
}
