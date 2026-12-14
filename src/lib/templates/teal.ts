import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const tealTemplate: TemplateConfig = createTemplateConfig({
  theme: "teal",
  page: {
    size: "a4",
    topMargin: "1.4cm",
    bottomMargin: "1.4cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#1F2937",
    name: "#0F766E",
    headline: "#334155",
    connections: "#64748B",
    sectionTitles: "#0F766E",
    links: "#0D9488",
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
    alignment: "left",
    connections: { showIcons: true, separator: "", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1.5pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "two-column-header",
    accentBarColor: "#0D9488",
    sectionTitleStyle: "left-bar",
  },
});
