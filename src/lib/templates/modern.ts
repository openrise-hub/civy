import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const modernTemplate: TemplateConfig = createTemplateConfig({
  theme: "modern",
  page: {
    size: "a4",
    topMargin: "1.45cm",
    bottomMargin: "1.45cm",
    leftMargin: "1.55cm",
    rightMargin: "1.55cm",
  },
  colors: {
    body: "#1F2937",
    name: "#1D4ED8",
    headline: "#3B82F6",
    connections: "#64748B",
    sectionTitles: "#1D4ED8",
    links: "#1D4ED8",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.5pt",
      name: "20pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10.5pt",
    },
  },
  header: {
    alignment: "center",
    connections: { showIcons: false, separator: "\u2022", spaceBetweenConnections: "0.35cm" },
  },
  sectionTitles: {
    type: "with_partial_line",
    lineThickness: "1.5pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.68em" },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "underline",
  },
});
