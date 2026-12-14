import type { TemplateConfig } from "@/types/template";
import { createTemplateConfig } from "./template-factory";

export const slateSidebarTemplate: TemplateConfig = createTemplateConfig({
  theme: "slate-sidebar",
  page: {
    size: "a4",
    topMargin: "1.3cm",
    bottomMargin: "1.3cm",
    leftMargin: "1.35cm",
    rightMargin: "1.35cm",
  },
  colors: {
    body: "#1E293B",
    name: "#0F172A",
    headline: "#059669",
    connections: "#64748B",
    sectionTitles: "#0F172A",
    links: "#059669",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.25pt",
      name: "19pt",
      entryHeading: "10.5pt",
      headline: "10.5pt",
      connections: "8.25pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.3cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.64em" },
  layout: {
    variant: "sidebar-left",
    sidebarBackground: "#0F172A",
    sidebarTextColor: "#F8FAFC",
    sidebarMutedColor: "#94A3B8",
    sidebarWidth: "31%",
    accentBarColor: "#059669",
    sectionTitleStyle: "underline",
  },
});

export const emeraldAtlasTemplate: TemplateConfig = createTemplateConfig({
  theme: "emerald-atlas",
  page: {
    size: "a4",
    topMargin: "1.3cm",
    bottomMargin: "1.3cm",
    leftMargin: "1.35cm",
    rightMargin: "1.35cm",
  },
  colors: {
    body: "#1F2937",
    name: "#064E3B",
    headline: "#059669",
    connections: "#4B5563",
    sectionTitles: "#065F46",
    links: "#059669",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.25pt",
      name: "19pt",
      entryHeading: "10.5pt",
      headline: "10.5pt",
      connections: "8.25pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.3cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.64em" },
  layout: {
    variant: "sidebar-left",
    sidebarBackground: "#EEF5F1",
    sidebarTextColor: "#0F291E",
    sidebarMutedColor: "#4B6358",
    sidebarWidth: "30%",
    accentBarColor: "#059669",
    sectionTitleStyle: "left-bar",
  },
});

export const vanguardBannerTemplate: TemplateConfig = createTemplateConfig({
  theme: "vanguard-banner",
  page: {
    size: "a4",
    topMargin: "1.35cm",
    bottomMargin: "1.35cm",
    leftMargin: "1.5cm",
    rightMargin: "1.5cm",
  },
  colors: {
    body: "#1E293B",
    name: "#0B1215",
    headline: "#059669",
    connections: "#475569",
    sectionTitles: "#0B1215",
    links: "#059669",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.5pt",
      name: "22pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "banner-header",
    bannerBackground: "#0B1215",
    bannerTextColor: "#FFFFFF",
    bannerSubtextColor: "#CBD5E1",
    accentBarColor: "#059669",
    sectionTitleStyle: "left-bar",
  },
});

export const cobaltBannerTemplate: TemplateConfig = createTemplateConfig({
  theme: "cobalt-banner",
  page: {
    size: "us-letter",
    topMargin: "0.52in",
    bottomMargin: "0.52in",
    leftMargin: "0.58in",
    rightMargin: "0.58in",
  },
  colors: {
    body: "#1E293B",
    name: "#1E3A5F",
    headline: "#2563EB",
    connections: "#475569",
    sectionTitles: "#1E3A5F",
    links: "#1D4ED8",
  },
  typography: {
    lineSpacing: "1.34",
    fontSize: {
      body: "9.5pt",
      name: "21pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.32cm", spaceBelow: "0.16cm" },
  sections: { spaceBetweenRegularEntries: "0.66em" },
  layout: {
    variant: "banner-header",
    bannerBackground: "#1E3A5F",
    bannerTextColor: "#FFFFFF",
    bannerSubtextColor: "#BFDBFE",
    accentBarColor: "#38BDF8",
    sectionTitleStyle: "band",
  },
});

export const clinicalTemplate: TemplateConfig = createTemplateConfig({
  theme: "clinical",
  page: {
    size: "us-letter",
    topMargin: "0.5in",
    bottomMargin: "0.5in",
    leftMargin: "0.55in",
    rightMargin: "0.55in",
    showFooter: true,
  },
  colors: {
    body: "#1F2937",
    name: "#164E63",
    headline: "#0E7490",
    connections: "#475569",
    sectionTitles: "#164E63",
    links: "#0E7490",
  },
  typography: {
    lineSpacing: "1.32",
    fontSize: {
      body: "9.25pt",
      name: "20pt",
      entryHeading: "10.25pt",
      headline: "11pt",
      connections: "8.25pt",
      sectionTitles: "10pt",
    },
  },
  sectionTitles: { spaceAbove: "0.3cm", spaceBelow: "0.15cm" },
  sections: { spaceBetweenRegularEntries: "0.6em" },
  layout: {
    variant: "banner-header",
    bannerBackground: "#164E63",
    bannerTextColor: "#FFFFFF",
    bannerSubtextColor: "#CFFAFE",
    accentBarColor: "#14B8A6",
    sectionTitleStyle: "band",
  },
});
