import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const classicTemplate: TemplateConfig = createTemplateConfig({
  theme: "classic",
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
    name: "#003B73",
    headline: "#1E3A5F",
    connections: "#475569",
    sectionTitles: "#003B73",
    links: "#003B73",
  },
  typography: {
    lineSpacing: "1.32",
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
      name: "20pt",
      entryHeading: "10.5pt",
      headline: "10.5pt",
      connections: "8.5pt",
      sectionTitles: "10.5pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "center",
    connections: { showIcons: false, separator: "|", spaceBetweenConnections: "0.35cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1pt",
    spaceAbove: "0.32cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.65em" },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "double-rule",
  },
});
