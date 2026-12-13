import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const academicTemplate: TemplateConfig = createTemplateConfig({
  theme: "academic",
  page: {
    size: "us-letter",
    topMargin: "0.55in",
    bottomMargin: "0.55in",
    leftMargin: "0.6in",
    rightMargin: "0.6in",
    showFooter: true,
    showTopNote: false,
  },
  colors: {
    body: "#111827",
    name: "#111827",
    headline: "#374151",
    connections: "#4B5563",
    sectionTitles: "#111827",
    links: "#1D4ED8",
  },
  typography: {
    lineSpacing: "1.3",
    fontFamily: {
      body: "Georgia, serif",
      name: "Georgia, serif",
      headline: "Georgia, serif",
      connections: "Georgia, serif",
      sectionTitles: "Georgia, serif",
    },
    fontSize: {
      body: "9pt",
      name: "18pt",
      entryHeading: "10pt",
      headline: "10.5pt",
      connections: "8pt",
      sectionTitles: "10pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "center",
    spaceBelowConnections: "0.22cm",
    connections: { showIcons: false, separator: "\u2022", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "0.75pt",
    spaceAbove: "0.28cm",
    spaceBelow: "0.14cm",
  },
  sections: {
    spaceBetweenRegularEntries: "0.55em",
    spaceBetweenTextBasedEntries: "0.18em",
  },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "double-rule",
  },
});
