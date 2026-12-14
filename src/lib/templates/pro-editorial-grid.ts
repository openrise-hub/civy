import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const swissTemplate: TemplateConfig = createTemplateConfig({
  theme: "swiss",
  page: {
    size: "a4",
    topMargin: "1.45cm",
    bottomMargin: "1.45cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#18181B",
    name: "#09090B",
    headline: "#DC2626",
    connections: "#52525B",
    sectionTitles: "#DC2626",
    links: "#DC2626",
  },
  typography: {
    lineSpacing: "1.34",
    fontFamily: {
      body: "Helvetica",
      name: "Helvetica",
      headline: "Helvetica",
      connections: "Helvetica",
      sectionTitles: "Helvetica",
    },
    fontSize: {
      body: "9.25pt",
      name: "22pt",
      entryHeading: "10.25pt",
      headline: "11pt",
      connections: "8.25pt",
      sectionTitles: "9pt",
    },
  },
  header: {
    alignment: "left",
    connections: { showIcons: false, separator: "/", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "swiss-grid",
    railLabelWidth: "23%",
    accentBarColor: "#DC2626",
    sectionTitleStyle: "plain",
  },
});

export const monolithMonoTemplate: TemplateConfig = createTemplateConfig({
  theme: "monolith-mono",
  page: {
    size: "a4",
    topMargin: "1.4cm",
    bottomMargin: "1.4cm",
    leftMargin: "1.45cm",
    rightMargin: "1.45cm",
  },
  colors: {
    body: "#1E293B",
    name: "#0F172A",
    headline: "#334155",
    connections: "#64748B",
    sectionTitles: "#0F172A",
    links: "#0F172A",
  },
  typography: {
    lineSpacing: "1.34",
    fontFamily: {
      body: "Inter",
      name: "Courier",
      headline: "Courier",
      connections: "Courier",
      sectionTitles: "Courier",
    },
    fontSize: {
      body: "9.25pt",
      name: "19pt",
      entryHeading: "10pt",
      headline: "10.5pt",
      connections: "8pt",
      sectionTitles: "9pt",
    },
  },
  header: {
    alignment: "left",
    connections: { showIcons: false, separator: "|", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.64em" },
  layout: {
    variant: "swiss-grid",
    railLabelWidth: "24%",
    accentBarColor: "#0F172A",
    sectionTitleStyle: "plain",
  },
});

export const nordicRailTemplate: TemplateConfig = createTemplateConfig({
  theme: "nordic-rail",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.4cm",
    rightMargin: "1.4cm",
  },
  colors: {
    body: "#1E293B",
    name: "#0F172A",
    headline: "#3B82F6",
    connections: "#64748B",
    sectionTitles: "#0F172A",
    links: "#2563EB",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.25pt",
      name: "19pt",
      entryHeading: "10.25pt",
      headline: "10.5pt",
      connections: "8.25pt",
      sectionTitles: "9.75pt",
    },
  },
  sectionTitles: { spaceAbove: "0.3cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.64em" },
  layout: {
    variant: "sidebar-right",
    sidebarBackground: "#F8FAFC",
    sidebarTextColor: "#0F172A",
    sidebarMutedColor: "#64748B",
    sidebarWidth: "30%",
    accentBarColor: "#2563EB",
    sectionTitleStyle: "underline",
  },
});

export const atelierTemplate: TemplateConfig = createTemplateConfig({
  theme: "atelier",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.4cm",
    rightMargin: "1.4cm",
  },
  colors: {
    body: "#292524",
    name: "#1C1917",
    headline: "#9A6B2F",
    connections: "#78716C",
    sectionTitles: "#9A6B2F",
    links: "#9A6B2F",
  },
  typography: {
    lineSpacing: "1.36",
    fontFamily: {
      body: "Inter",
      name: "Georgia, serif",
      headline: "Georgia, serif",
      connections: "Inter",
      sectionTitles: "Georgia, serif",
    },
    fontSize: {
      body: "9.25pt",
      name: "20pt",
      entryHeading: "10.25pt",
      headline: "10.5pt",
      connections: "8.25pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "sidebar-right",
    sidebarBackground: "#FAF7F2",
    sidebarTextColor: "#292524",
    sidebarMutedColor: "#78716C",
    sidebarWidth: "31%",
    accentBarColor: "#9A6B2F",
    sectionTitleStyle: "side-lines",
  },
});

export const chronoLineTemplate: TemplateConfig = createTemplateConfig({
  theme: "chrono-line",
  page: {
    size: "a4",
    topMargin: "1.4cm",
    bottomMargin: "1.4cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#1F2937",
    name: "#0B1215",
    headline: "#059669",
    connections: "#64748B",
    sectionTitles: "#059669",
    links: "#059669",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.5pt",
      name: "21pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "9.5pt",
    },
  },
  header: {
    alignment: "left",
    connections: { showIcons: true, separator: "\u2022", spaceBetweenConnections: "0.35cm" },
  },
  sectionTitles: { spaceAbove: "0.34cm", spaceBelow: "0.18cm" },
  sections: { spaceBetweenRegularEntries: "0.68em" },
  layout: {
    variant: "timeline",
    accentBarColor: "#059669",
    sectionTitleStyle: "pill",
  },
});

export const boardroomTemplate: TemplateConfig = createTemplateConfig({
  theme: "boardroom",
  page: {
    size: "us-letter",
    topMargin: "0.55in",
    bottomMargin: "0.55in",
    leftMargin: "0.62in",
    rightMargin: "0.62in",
    showFooter: true,
  },
  colors: {
    body: "#1C1917",
    name: "#1C1917",
    headline: "#7C2D36",
    connections: "#57534E",
    sectionTitles: "#7C2D36",
    links: "#7C2D36",
  },
  typography: {
    lineSpacing: "1.36",
    alignment: "justified",
    fontFamily: {
      body: "Georgia, serif",
      name: "Georgia, serif",
      headline: "Georgia, serif",
      connections: "Georgia, serif",
      sectionTitles: "Georgia, serif",
    },
    fontSize: {
      body: "9.5pt",
      name: "22pt",
      entryHeading: "10.5pt",
      headline: "11pt",
      connections: "8.5pt",
      sectionTitles: "10.5pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "left",
    connections: { showIcons: false, separator: "|", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1.25pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.7em" },
  layout: {
    variant: "two-column-header",
    accentBarColor: "#7C2D36",
    sectionTitleStyle: "double-rule",
  },
});
