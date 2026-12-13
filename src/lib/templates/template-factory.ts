import type { TemplateConfig, TemplateLayoutConfig } from "@/types/template";

export interface TemplatePresetInput {
  theme: string;
  page?: Partial<TemplateConfig["page"]>;
  colors?: Partial<TemplateConfig["colors"]>;
  typography?: {
    lineSpacing?: string;
    alignment?: TemplateConfig["typography"]["alignment"];
    dateAndLocationColumnAlignment?: TemplateConfig["typography"]["dateAndLocationColumnAlignment"];
    fontFamily?: Partial<TemplateConfig["typography"]["fontFamily"]>;
    fontSize?: Partial<TemplateConfig["typography"]["fontSize"]>;
    smallCaps?: Partial<TemplateConfig["typography"]["smallCaps"]>;
    bold?: Partial<TemplateConfig["typography"]["bold"]>;
  };
  links?: Partial<TemplateConfig["links"]>;
  header?: Omit<Partial<TemplateConfig["header"]>, "connections"> & {
    connections?: Partial<TemplateConfig["header"]["connections"]>;
  };
  sectionTitles?: Partial<TemplateConfig["sectionTitles"]>;
  sections?: Partial<TemplateConfig["sections"]>;
  entries?: Omit<Partial<TemplateConfig["entries"]>, "summary" | "highlights"> & {
    summary?: Partial<TemplateConfig["entries"]["summary"]>;
    highlights?: Partial<TemplateConfig["entries"]["highlights"]>;
  };
  layout?: TemplateLayoutConfig;
}

const DEFAULT_TEMPLATES: TemplateConfig["templates"] = {
  footer: "NAME - PAGE_NUMBER / TOTAL_PAGES",
  topNote: "Last updated CURRENT_DATE",
  singleDate: "MONTH_ABBREVIATION YEAR",
  dateRange: "START_DATE - END_DATE",
  timeSpan: "HOW_MANY_YEARS years HOW_MANY_MONTHS months",
  oneLineEntry: { mainColumn: "**LABEL:** DETAILS" },
  educationEntry: {
    mainColumn: "**INSTITUTION**, AREA\nSUMMARY\nHIGHLIGHTS",
    degreeColumn: "**DEGREE**",
    dateAndLocationColumn: "LOCATION\nDATE",
  },
  normalEntry: {
    mainColumn: "**NAME**\nSUMMARY\nHIGHLIGHTS",
    dateAndLocationColumn: "LOCATION\nDATE",
  },
  experienceEntry: {
    mainColumn: "**COMPANY**, POSITION\nSUMMARY\nHIGHLIGHTS",
    dateAndLocationColumn: "LOCATION\nDATE",
  },
  publicationEntry: {
    mainColumn: "**TITLE**\nSUMMARY\nAUTHORS\nURL (JOURNAL)",
    dateAndLocationColumn: "DATE",
  },
};

function buildFontFamily(
  input?: Partial<TemplateConfig["typography"]["fontFamily"]>,
): TemplateConfig["typography"]["fontFamily"] {
  const base = input?.body ?? "Inter";
  return {
    body: base,
    name: base,
    headline: base,
    connections: base,
    sectionTitles: base,
    ...input,
  };
}

function buildTypography(input?: TemplatePresetInput["typography"]): TemplateConfig["typography"] {
  const cfg = input ?? {};
  return {
    lineSpacing: cfg.lineSpacing ?? "1.34",
    alignment: cfg.alignment ?? "left",
    dateAndLocationColumnAlignment: cfg.dateAndLocationColumnAlignment ?? "right",
    fontFamily: buildFontFamily(cfg.fontFamily),
    fontSize: {
      body: "9.5pt",
      name: "20pt",
      entryHeading: "10.5pt",
      headline: "11.5pt",
      connections: "8.5pt",
      sectionTitles: "10.5pt",
      ...cfg.fontSize,
    },
    smallCaps: {
      name: false,
      headline: false,
      connections: false,
      sectionTitles: false,
      ...cfg.smallCaps,
    },
    bold: {
      name: true,
      entryHeading: true,
      headline: false,
      connections: false,
      sectionTitles: true,
      ...cfg.bold,
    },
  };
}

function buildHeader(input?: TemplatePresetInput["header"]): TemplateConfig["header"] {
  const { connections, ...rest } = input ?? {};
  return {
    alignment: "left",
    photoWidth: "2.8cm",
    photoPosition: "left",
    photoSpaceLeft: "0.35cm",
    photoSpaceRight: "0.35cm",
    spaceBelowName: "0.08cm",
    spaceBelowHeadline: "0.08cm",
    spaceBelowConnections: "0.28cm",
    ...rest,
    connections: {
      phoneNumberFormat: "national",
      hyperlink: true,
      showIcons: true,
      displayUrlsInsteadOfUsernames: false,
      separator: "|",
      spaceBetweenConnections: "0.35cm",
      ...connections,
    },
  };
}

function buildEntries(input?: TemplatePresetInput["entries"]): TemplateConfig["entries"] {
  const { summary, highlights, ...rest } = input ?? {};
  return {
    dateAndLocationWidth: "4cm",
    sideSpace: "0.15cm",
    spaceBetweenColumns: "0.1cm",
    allowPageBreak: false,
    shortSecondRow: true,
    degreeWidth: "1cm",
    ...rest,
    summary: {
      spaceAbove: "0cm",
      spaceLeft: "0cm",
      ...summary,
    },
    highlights: {
      bullet: "\u2022",
      nestedBullet: "\u2022",
      spaceLeft: "0.15cm",
      spaceAbove: "0cm",
      spaceBetweenItems: "0.1em",
      spaceBetweenBulletAndText: "0.45em",
      ...highlights,
    },
  };
}

export function createTemplateConfig(input: TemplatePresetInput): TemplateConfig {
  const accent = input.colors?.name ?? "#0F172A";
  const config: TemplateConfig = {
    theme: input.theme,
    page: {
      size: "a4",
      topMargin: "1.45cm",
      bottomMargin: "1.45cm",
      leftMargin: "1.55cm",
      rightMargin: "1.55cm",
      showFooter: false,
      showTopNote: false,
      ...input.page,
    },
    colors: {
      body: "#1F2937",
      name: accent,
      headline: "#475569",
      connections: "#64748B",
      sectionTitles: accent,
      links: accent,
      footer: "#94A3B8",
      topNote: "#94A3B8",
      ...input.colors,
    },
    typography: buildTypography(input.typography),
    links: {
      underline: false,
      showExternalLinkIcon: false,
      ...input.links,
    },
    header: buildHeader(input.header),
    sectionTitles: {
      type: "with_full_line",
      lineThickness: "1pt",
      spaceAbove: "0.34cm",
      spaceBelow: "0.18cm",
      ...input.sectionTitles,
    },
    sections: {
      allowPageBreak: true,
      spaceBetweenRegularEntries: "0.72em",
      spaceBetweenTextBasedEntries: "0.22em",
      showTimeSpansIn: ["experience"],
      ...input.sections,
    },
    entries: buildEntries(input.entries),
    templates: DEFAULT_TEMPLATES,
  };
  if (input.layout) {
    config.layout = input.layout;
  }
  return config;
}
