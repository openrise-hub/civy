import { getAllIndustries, getTemplateList } from "@/lib/templates/registry";

export function listTemplatesForMcp(industry?: string): {
  total: number;
  industries: string[];
  templates: {
    id: string;
    name: string;
    description: string;
    industries: string[];
    isPro: boolean;
    layoutVariant: string;
    supportedPageSizes: readonly string[];
    defaultColors: { pageBg: string; accent: string; text: string };
  }[];
} {
  const needle = industry?.trim().toLowerCase() ?? "";
  const all = getTemplateList();
  const filtered = needle
    ? all.filter((entry) =>
        entry.industries.some((item) => item.toLowerCase().includes(needle)),
      )
    : all;

  return {
    total: filtered.length,
    industries: getAllIndustries(),
    templates: filtered.map((entry) => ({
      id: entry.id,
      name: entry.name,
      description: entry.description,
      industries: entry.industries,
      isPro: entry.isPro,
      layoutVariant: entry.config.layout?.variant ?? "single-classic",
      supportedPageSizes: ["us-letter", "a4"],
      defaultColors: {
        pageBg: entry.config.layout?.pageBackground ?? "#FFFFFF",
        accent: entry.config.colors.sectionTitles,
        text: entry.config.colors.body,
      },
    })),
  };
}
