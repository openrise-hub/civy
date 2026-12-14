import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const darkTemplate: TemplateConfig = createTemplateConfig({
  theme: "dark",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#E2E8F0",
    name: "#F8FAFC",
    headline: "#38BDF8",
    connections: "#94A3B8",
    sectionTitles: "#38BDF8",
    links: "#7DD3FC",
    footer: "#64748B",
    topNote: "#64748B",
  },
  typography: {
    lineSpacing: "1.35",
    fontSize: {
      body: "9.5pt",
      name: "21pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10pt",
    },
  },
  header: {
    alignment: "left",
    connections: { showIcons: true, separator: "\u2022", spaceBetweenConnections: "0.35cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.68em" },
  layout: {
    variant: "banner-header",
    pageBackground: "#0B1215",
    bannerBackground: "#111C22",
    bannerTextColor: "#F8FAFC",
    bannerSubtextColor: "#94A3B8",
    accentBarColor: "#38BDF8",
    sectionTitleStyle: "underline",
  },
});
