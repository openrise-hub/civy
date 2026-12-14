import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const minimalTemplate: TemplateConfig = createTemplateConfig({
  theme: "minimal",
  page: {
    size: "a4",
    topMargin: "1.4cm",
    bottomMargin: "1.4cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#18181B",
    name: "#09090B",
    headline: "#52525B",
    connections: "#71717A",
    sectionTitles: "#09090B",
    links: "#18181B",
  },
  typography: {
    lineSpacing: "1.32",
    fontSize: {
      body: "9.5pt",
      name: "19pt",
      entryHeading: "10.5pt",
      headline: "11pt",
      connections: "8.5pt",
      sectionTitles: "9.5pt",
    },
    bold: { sectionTitles: true },
  },
  links: { underline: true },
  header: {
    alignment: "left",
    connections: { showIcons: false, separator: "/", spaceBetweenConnections: "0.3cm" },
  },
  sectionTitles: {
    type: "without_line",
    lineThickness: "0pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.14cm",
  },
  sections: { spaceBetweenRegularEntries: "0.62em" },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "plain",
  },
});
