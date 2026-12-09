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
  return {
    page: {
      paddingTop: parseDimensionToPoints(page.topMargin),
      paddingBottom: parseDimensionToPoints(page.bottomMargin),
      paddingLeft: parseDimensionToPoints(page.leftMargin),
      paddingRight: parseDimensionToPoints(page.rightMargin),
      fontFamily: typography.fontFamily.body,
      fontSize: bodySize,
      lineHeight: parsePdfLineSpacing(typography.lineSpacing),
      backgroundColor: "#ffffff",
      color: colors.body,
      height: pageDims.height,
    },
    name: {
      fontSize: parseFontSizeToPoints(typography.fontSize.name),
      fontFamily: typography.fontFamily.name,
      fontWeight: typography.bold.name ? "bold" : "normal",
      color: colors.name,
    },
    entryHeading: {
      fontSize: parseFontSizeToPoints(typography.fontSize.entryHeading),
      fontFamily: typography.fontFamily.name,
      fontWeight: typography.bold.entryHeading ? "bold" : "normal",
      color: colors.name,
    },
    headline: {
      fontSize: parseFontSizeToPoints(typography.fontSize.headline),
      fontFamily: typography.fontFamily.headline,
      fontWeight: typography.bold.headline ? "bold" : "normal",
      color: colors.headline,
    },
    header: {
      flexDirection: "column",
      alignItems: getFlexAlignment(header.alignment),
      marginBottom: parseDimensionToPoints(header.spaceBelowConnections),
    },
    nameRow: { marginBottom: parseDimensionToPoints(header.spaceBelowName) },
    headlineRow: { marginBottom: parseDimensionToPoints(header.spaceBelowHeadline) },
    contactRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: header.alignment === "center" ? "center" : "flex-start",
      gap: parseDimensionToPoints(header.connections.spaceBetweenConnections),
      marginBottom: 0,
    },
    contactItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      fontFamily: typography.fontFamily.connections,
      fontSize: connectionsSize,
      color: colors.connections,
    },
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
  const { colors, typography, page, sectionTitles, entries } = config;
  const borderWidth =
    sectionTitles.type !== "without_line" ? Number.parseFloat(sectionTitles.lineThickness) : 0;

  return {
    section: {
      marginBottom:
        parseDimensionToPoints(sectionTitles.spaceAbove) +
        parseDimensionToPoints(sectionTitles.spaceBelow) +
        4,
    },
    sectionTitle: {
      fontSize: parseFontSizeToPoints(typography.fontSize.sectionTitles),
      fontFamily: typography.fontFamily.sectionTitles,
      fontWeight: typography.bold.sectionTitles ? "bold" : "normal",
      textTransform: "uppercase",
      color: colors.sectionTitles,
      borderBottomWidth: borderWidth,
      borderBottomStyle: "solid",
      borderBottomColor: colors.sectionTitles,
      marginBottom: parseDimensionToPoints(sectionTitles.spaceBelow),
      paddingBottom: 4,
    },
    sectionContent: { marginTop: 4 },
    listItem: { marginBottom: parseDimensionToPoints(entries.spaceBetweenColumns) || 8 },
    ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    ratingLabel: { fontSize: connectionsSize, marginRight: 8, color: colors.body },
    barContainer: { width: 60, height: 6, backgroundColor: "#e5e7eb", borderRadius: 3 },
    barFill: { height: "100%", borderRadius: 3, backgroundColor: colors.sectionTitles },
    dotsContainer: { flexDirection: "row", gap: 3 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    gridItem: { flex: 1 },
    inline: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    footer: page.showFooter
      ? {
          position: "absolute",
          bottom: 20,
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: connectionsSize,
          fontFamily: typography.fontFamily.connections,
          color: colors.footer,
        }
      : undefined,
    topNote: page.showTopNote
      ? {
          fontSize: connectionsSize,
          fontFamily: typography.fontFamily.connections,
          color: colors.topNote,
          marginBottom: 12,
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
