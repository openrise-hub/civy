import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const carbonTemplate: TemplateConfig = createTemplateConfig({
  theme: "carbon",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.45cm",
    rightMargin: "1.45cm",
  },
  colors: {
    body: "#1E293B",
    name: "#0B1215",
    headline: "#334155",
    connections: "#475569",
    sectionTitles: "#0B1215",
    links: "#0B1215",
  },
  typography: {
    lineSpacing: "1.32",
    fontSize: {
      body: "9.5pt",
      name: "21pt",
      entryHeading: "10.5pt",
      headline: "11pt",
      connections: "8.25pt",
      sectionTitles: "9.75pt",
    },
    bold: { sectionTitles: true },
  },
  header: {
    alignment: "left",
    connections: { showIcons: true, separator: "|", spaceBetweenConnections: "0.25cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1.25pt",
    spaceAbove: "0.32cm",
    spaceBelow: "0.14cm",
  },
  sections: { spaceBetweenRegularEntries: "0.62em" },
  layout: {
    variant: "two-column-header",
    pageBackground: "#FFFFFF",
    accentBarColor: "#0B1215",
    sectionTitleStyle: "underline",
  },
});
