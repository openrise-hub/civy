import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const professionalTemplate: TemplateConfig = createTemplateConfig({
  theme: "professional",
  page: {
    size: "us-letter",
    topMargin: "0.55in",
    bottomMargin: "0.55in",
    leftMargin: "0.6in",
    rightMargin: "0.6in",
  },
  colors: {
    body: "#1F2937",
    name: "#0F3D6E",
    headline: "#334155",
    connections: "#475569",
    sectionTitles: "#0F3D6E",
    links: "#0F3D6E",
  },
  typography: {
    lineSpacing: "1.34",
    alignment: "justified",
    fontSize: {
      body: "9.5pt",
      name: "21pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10.5pt",
    },
  },
  header: {
    alignment: "left",
    connections: { showIcons: true, separator: "", spaceBetweenConnections: "0.25cm" },
  },
  sectionTitles: {
    type: "with_full_line",
    lineThickness: "1.5pt",
    spaceAbove: "0.34cm",
    spaceBelow: "0.18cm",
  },
  sections: { spaceBetweenRegularEntries: "0.68em" },
  layout: {
    variant: "two-column-header",
    accentBarColor: "#0F3D6E",
    sectionTitleStyle: "underline",
  },
});
