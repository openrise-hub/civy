import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const creativeTemplate: TemplateConfig = createTemplateConfig({
  theme: "creative",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.4cm",
    rightMargin: "1.4cm",
  },
  colors: {
    body: "#1F2937",
    name: "#312E81",
    headline: "#4F46E5",
    connections: "#64748B",
    sectionTitles: "#4F46E5",
    links: "#4F46E5",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.5pt",
      name: "19pt",
      entryHeading: "10.5pt",
      headline: "10.5pt",
      connections: "8.5pt",
      sectionTitles: "10pt",
    },
  },
  entries: { highlights: { bullet: "\u25c6", nestedBullet: "\u25c6" } },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "sidebar-left",
    sidebarBackground: "#1E1B4B",
    sidebarTextColor: "#EEF2FF",
    sidebarMutedColor: "#A5B4FC",
    sidebarWidth: "31%",
    accentBarColor: "#818CF8",
    sectionTitleStyle: "left-bar",
  },
});
