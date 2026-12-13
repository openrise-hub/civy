import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const executiveTemplate: TemplateConfig = createTemplateConfig({
  theme: "executive",
  page: {
    size: "a4",
    topMargin: "1.55cm",
    bottomMargin: "1.55cm",
    leftMargin: "1.65cm",
    rightMargin: "1.65cm",
  },
  colors: {
    body: "#1F2937",
    name: "#111827",
    headline: "#92400E",
    connections: "#4B5563",
    sectionTitles: "#111827",
    links: "#92400E",
  },
  typography: {
    lineSpacing: "1.38",
    fontFamily: {
      body: "Inter",
      name: "Georgia, serif",
      headline: "Inter",
      connections: "Inter",
      sectionTitles: "Georgia, serif",
    },
    fontSize: {
      body: "9.5pt",
      name: "22pt",
      entryHeading: "11pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "11pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "left",
    connections: { showIcons: true, separator: "", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1.25pt",
    spaceAbove: "0.38cm",
    spaceBelow: "0.2cm",
  },
  sections: { spaceBetweenRegularEntries: "0.78em" },
  layout: {
    variant: "two-column-header",
    accentBarColor: "#92400E",
    sectionTitleStyle: "double-rule",
  },
});
