import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const warmTemplate: TemplateConfig = createTemplateConfig({
  theme: "warm",
  page: {
    size: "a4",
    topMargin: "1.45cm",
    bottomMargin: "1.45cm",
    leftMargin: "1.55cm",
    rightMargin: "1.55cm",
  },
  colors: {
    body: "#44403C",
    name: "#B45309",
    headline: "#78716C",
    connections: "#78716C",
    sectionTitles: "#B45309",
    links: "#B45309",
  },
  typography: {
    lineSpacing: "1.36",
    fontSize: {
      body: "9.5pt",
      name: "20pt",
      entryHeading: "10.5pt",
      headline: "11pt",
      connections: "8.5pt",
      sectionTitles: "10pt",
    },
    smallCaps: { sectionTitles: true },
  },
  header: {
    alignment: "center",
    connections: { showIcons: false, separator: "\u2022", spaceBetweenConnections: "0.35cm" },
  },
  sectionTitles: {
    type: "centered_with_partial_line",
    lineThickness: "1pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.68em" },
  entries: { highlights: { bullet: "-", nestedBullet: "\u2022" } },
  layout: {
    variant: "single-classic",
    sectionTitleStyle: "side-lines",
  },
});
