import type { Style } from "@react-pdf/types";
import type { TemplateConfig } from "@/types/template";
import {
  PAGE_DIMENSIONS,
  parseDimensionToPoints,
  parseFontSizeToPoints,
  parsePdfLineSpacing,
} from "@/lib/templates/metrics";

export interface PdfStyleSheet {
  page: Style;
  name: Style;
  entryHeading: Style;
  headline: Style;
  header: Style;
  nameRow: Style;
  headlineRow: Style;
  contactRow: Style;
  contactItem: Style;
  section: Style;
  sectionTitle: Style;
  sectionContent: Style;
  listItem: Style;
  ratingRow: Style;
  ratingLabel: Style;
  barContainer: Style;
  barFill: Style;
  dotsContainer: Style;
  dot: Style;
  grid: Style;
  gridItem: Style;
  inline: Style;
  footer: Style | undefined;
  topNote: Style | undefined;
  connectorFontSize: number;
  bodyFontSize: number;
  linkDecoration: "underline" | "none";
}

function getFlexAlignment(
  alignment: TemplateConfig["header"]["alignment"],
): "center" | "flex-end" | "flex-start" {
  switch (alignment) {
    case "center":
      return "center";
    case "right":
      return "flex-end";
    case "left":
      return "flex-start";
  }
}

function resolvePageBg(config: TemplateConfig): string {
  return config.layout?.pageBackground ?? (config.theme === "dark" ? "#0B1215" : "#ffffff");
}

const SERIF_TOKENS = ["serif", "georgia", "times", "garamond", "merriweather", "playfair"];
const MONO_TOKENS = ["mono", "courier"];
const HELVETICA_TOKENS = ["helvetica", "arial"];

function resolvePdfFontFamily(family: string): string {
  const normalized = family.trim().toLowerCase();
  if (MONO_TOKENS.some((token) => normalized.includes(token))) return "Courier";
  if (SERIF_TOKENS.some((token) => normalized.includes(token))) return "Times-Roman";
  if (HELVETICA_TOKENS.includes(normalized)) return "Helvetica";
  return "Inter";
}

function buildHeaderAndPageStyles(
  config: TemplateConfig,
  bodySize: number,
  connectionsSize: number,
): Pick<
  PdfStyleSheet,
  "page" | "name" | "entryHeading" | "headline" | "header" | "nameRow" | "headlineRow" | "contactRow" | "contactItem"
> {
  const { colors, typography, page, header } = config;
  const pageDims = PAGE_DIMENSIONS[page.size];
  const bodyFont = resolvePdfFontFamily(typography.fontFamily.body);
  const nameFont = resolvePdfFontFamily(typography.fontFamily.name);
  const headlineFont = resolvePdfFontFamily(typography.fontFamily.headline);
  const connectionsFont = resolvePdfFontFamily(typography.fontFamily.connections);

  return {
    page: {
      paddingTop: parseDimensionToPoints(page.topMargin),
      paddingBottom: parseDimensionToPoints(page.bottomMargin),
      paddingLeft: parseDimensionToPoints(page.leftMargin),
      paddingRight: parseDimensionToPoints(page.rightMargin),
      fontFamily: bodyFont,
      fontSize: bodySize,
      lineHeight: Math.min(1.55, Math.max(1.22, parsePdfLineSpacing(typography.lineSpacing))),
      backgroundColor: resolvePageBg(config),
      color: colors.body,
      minHeight: pageDims.height,
    },
    name: {
      fontSize: parseFontSizeToPoints(typography.fontSize.name),
      fontFamily: nameFont,
      fontWeight: typography.bold.name ? "bold" : "normal",
      color: colors.name,
      lineHeight: 1.15,
    },
    entryHeading: {
      fontSize: parseFontSizeToPoints(typography.fontSize.entryHeading),
      fontFamily: nameFont,
      fontWeight: typography.bold.entryHeading ? "bold" : "normal",
      color: colors.name,
      lineHeight: 1.2,
    },
    headline: {
      fontSize: parseFontSizeToPoints(typography.fontSize.headline),
      fontFamily: headlineFont,
      fontWeight: typography.bold.headline ? "bold" : "normal",
      color: colors.headline,
      lineHeight: 1.25,
    },
    header: {
      flexDirection: "column",
      alignItems: getFlexAlignment(header.alignment),
      marginBottom: Math.min(16, Math.max(8, parseDimensionToPoints(header.spaceBelowConnections))),
    },
    nameRow: { marginBottom: 3 },
    headlineRow: { marginBottom: 5 },
    contactRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: header.alignment === "center" ? "center" : "flex-start",
      gap: Math.min(10, Math.max(4, parseDimensionToPoints(header.connections.spaceBetweenConnections))),
      marginBottom: 0,
    },
    contactItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      fontFamily: connectionsFont,
      fontSize: connectionsSize,
      color: colors.connections,
    },
  };
}

function resolveBandBg(config: TemplateConfig): string {
  if (config.layout?.pageBackground && config.layout.pageBackground !== "#ffffff") {
    return "#1E293B";
  }
  return "#F1F5F9";
}

function computeSectionBorder(config: TemplateConfig): {
  noLine: boolean;
  borderBottomWidth: number;
  isBoxed: boolean;
} {
  const titleStyle = config.layout?.sectionTitleStyle;
  const type = config.sectionTitles.type;
  const noLine = titleStyle === "plain" || type === "without_line" || type === "centered_without_line";
  const parsed = Number.parseFloat(config.sectionTitles.lineThickness) || 1;
  const width = noLine ? 0 : Math.max(0.75, Math.min(2, parsed));
  const isBoxed = titleStyle === "left-bar" || titleStyle === "band";
  const borderBottomWidth = isBoxed || titleStyle === "pill" ? 0 : width;
  return { noLine, borderBottomWidth, isBoxed };
}

function buildSectionTitleStyle(config: TemplateConfig): Style {
  const { colors, typography } = config;
  const titleStyle = config.layout?.sectionTitleStyle;
  const { noLine, borderBottomWidth, isBoxed } = computeSectionBorder(config);
  const isBand = titleStyle === "band";

  return {
    fontSize: parseFontSizeToPoints(typography.fontSize.sectionTitles),
    fontFamily: resolvePdfFontFamily(typography.fontFamily.sectionTitles),
    fontWeight: typography.bold.sectionTitles ? "bold" : "normal",
    textTransform: "uppercase",
    letterSpacing: 0.9,
    color: colors.sectionTitles,
    borderBottomWidth,
    borderBottomStyle: "solid",
    borderBottomColor: colors.sectionTitles,
    borderLeftWidth: titleStyle === "left-bar" ? 3 : 0,
    borderLeftColor: colors.sectionTitles,
    paddingLeft: isBoxed ? 6 : 0,
    paddingVertical: isBand ? 3 : 0,
    ...(isBand ? { backgroundColor: resolveBandBg(config) } : {}),
    marginBottom: 6,
    paddingBottom: noLine || isBoxed ? 2 : 3,
  };
}

function buildSectionAndWidgetStyles(
  config: TemplateConfig,
  connectionsSize: number,
): Omit<
  PdfStyleSheet,
  | "page"
  | "name"
  | "entryHeading"
  | "headline"
  | "header"
  | "nameRow"
  | "headlineRow"
  | "contactRow"
  | "contactItem"
  | "connectorFontSize"
  | "bodyFontSize"
  | "linkDecoration"
> {
  const { colors, typography, page, sectionTitles } = config;
  const connectionsFont = resolvePdfFontFamily(typography.fontFamily.connections);

  return {
    section: {
      marginBottom: Math.min(14, Math.max(8, parseDimensionToPoints(sectionTitles.spaceAbove))),
    },
    sectionTitle: buildSectionTitleStyle(config),
    sectionContent: { marginTop: 1 },
    listItem: { marginBottom: 4 },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    ratingLabel: { fontSize: connectionsSize, marginRight: 6, color: colors.body },
    barContainer: { width: 56, height: 5, backgroundColor: "#e5e7eb", borderRadius: 2 },
    barFill: { height: "100%", borderRadius: 2, backgroundColor: colors.sectionTitles },
    dotsContainer: { flexDirection: "row", gap: 3 },
    dot: { width: 5, height: 5, borderRadius: 3 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    gridItem: { flex: 1 },
    inline: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
    footer: page.showFooter
      ? {
          position: "absolute",
          bottom: 16,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: connectionsSize,
          fontFamily: connectionsFont,
          color: colors.footer,
        }
      : undefined,
    topNote: page.showTopNote
      ? {
          fontSize: connectionsSize,
          fontFamily: connectionsFont,
          color: colors.topNote,
          marginBottom: 8,
        }
      : undefined,
  };
}

export function buildPdfStyles(config: TemplateConfig): PdfStyleSheet {
  const bodySize = parseFontSizeToPoints(config.typography.fontSize.body);
  const connectionsSize = parseFontSizeToPoints(config.typography.fontSize.connections);

  return {
    ...buildHeaderAndPageStyles(config, bodySize, connectionsSize),
    ...buildSectionAndWidgetStyles(config, connectionsSize),
    connectorFontSize: connectionsSize,
    bodyFontSize: bodySize,
    linkDecoration: config.links.underline ? "underline" : "none",
  };
}
