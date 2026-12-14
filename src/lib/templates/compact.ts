import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const compactTemplate: TemplateConfig = createTemplateConfig({
  theme: "compact",
  page: {
    size: "a4",
    topMargin: "1.05cm",
    bottomMargin: "1.05cm",
    leftMargin: "1.2cm",
    rightMargin: "1.2cm",
  },
  colors: {
    body: "#18181B",
    name: "#111827",
    headline: "#52525B",
    connections: "#71717A",
    sectionTitles: "#111827",
    links: "#2563EB",
  },
  typography: {
    lineSpacing: "1.26",
    alignment: "justified",
    fontSize: {
      body: "8.5pt",
      name: "16pt",
      entryHeading: "9.5pt",
      headline: "10pt",
      connections: "8pt",
      sectionTitles: "9.5pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "left",
    photoWidth: "2.2cm",
    spaceBelowConnections: "0.18cm",
    connections: { showIcons: false, separator: "|", spaceBetweenConnections: "0.25cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "0.75pt",
    spaceAbove: "0.24cm",
    spaceBelow: "0.12cm",
  },
  sections: {
    spaceBetweenRegularEntries: "0.45em",
    spaceBetweenTextBasedEntries: "0.15em",
  },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "underline",
  },
});
