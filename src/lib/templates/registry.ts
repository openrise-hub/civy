import type { TemplateConfig } from "@/types/template";
import { modernTemplate } from "./modern";
import { classicTemplate } from "./classic";
import { minimalTemplate } from "./minimal";
import { professionalTemplate } from "./professional";
import { creativeTemplate } from "./creative";
import { executiveTemplate } from "./executive";
import { academicTemplate } from "./academic";
import { darkTemplate } from "./dark";
import { tealTemplate } from "./teal";
import { compactTemplate } from "./compact";
import { warmTemplate } from "./warm";

export interface TemplateEntry {
  name: string;
  description: string;
  industries: string[];
  config: TemplateConfig;
}

export const templateRegistry: Record<string, TemplateEntry> = {
  modern: {
    name: "Modern",
    description: "Clean, professional design with blue accents and partial-line section titles.",
    industries: ["Technology", "Finance", "Consulting", "Healthcare", "Banking", "Insurance", "RealEstate"],
    config: modernTemplate,
  },
  classic: {
    name: "Classic",
    description: "Traditional ATS-friendly layout with navy accents, justified text, and date-right alignment.",
    industries: ["Legal", "Finance", "Government", "Corporate", "Banking", "Accounting", "HumanResources"],
    config: classicTemplate,
  },
  minimal: {
    name: "Minimal",
    description: "Black text, no section lines, left-aligned header. Maximum content density for tech and engineering roles.",
    industries: ["Technology", "Engineering", "Startups", "Design", "SaaS", "Telecommunications", "Ecommerce"],
    config: minimalTemplate,
  },
  professional: {
    name: "Professional",
    description: "Navy accents with full-width section borders and justified text. Ideal for business, finance, and law.",
    industries: ["Consulting", "Management", "Sales", "Business", "Operations", "Marketing", "HumanResources"],
    config: professionalTemplate,
  },
  creative: {
    name: "Creative",
    description: "Teal accents, centered section titles with side lines, small-caps name, and diamond bullet points.",
    industries: ["Design", "Marketing", "Media", "CreativeArts", "Entertainment", "Advertising", "Fashion"],
    config: creativeTemplate,
  },
  executive: {
    name: "Executive",
    description: "Large 30pt name, wide margins, generous spacing, and centered section titles. Built for senior leadership.",
    industries: ["Executive", "Management", "Leadership", "CorporateGovernance", "Nonprofit", "BoardOfDirectors"],
    config: executiveTemplate,
  },
  academic: {
    name: "Academic",
    description: "Compact 9pt body, US Letter, tight spacing, small-caps section titles, and page-numbered footer. High-density for CVs.",
    industries: ["Academia", "Research", "Science", "Education", "Healthcare", "Pharmaceuticals", "Biotech"],
    config: academicTemplate,
  },
  dark: {
    name: "Dark",
    description: "Dark background, light text, full-width section lines. Distinctive and modern for tech and creative roles.",
    industries: ["Technology", "Design", "Startups", "Media", "Entertainment", "CreativeArts", "SaaS"],
    config: darkTemplate,
  },
  teal: {
    name: "Teal",
    description: "Teal accents with centered section titles, bold entry headings, and clean typography.",
    industries: ["Technology", "Consulting", "Marketing", "Management", "Business", "Operations", "Sales"],
    config: tealTemplate,
  },
  compact: {
    name: "Compact",
    description: "Tight margins, small fonts, justified text. Maximum content in minimum space, fitting everything on one page.",
    industries: ["Technology", "Engineering", "Finance", "Academia", "Science", "Research", "Consulting"],
    config: compactTemplate,
  },
  warm: {
    name: "Warm",
    description: "Amber accents, hyphen bullets, centered section titles, and warm stone-gray body text.",
    industries: ["Design", "Marketing", "CreativeArts", "Education", "Nonprofit", "HumanResources", "SocialImpact"],
    config: warmTemplate,
  },
};

export function getTemplateList(): TemplateEntry[] {
  return Object.values(templateRegistry);
}

export function getTemplateConfig(name: string): TemplateConfig {
  const entry = Object.hasOwn(templateRegistry, name) ? templateRegistry[name] : undefined;
  if (!entry) {
    throw new Error(`Template "${name}" not found in registry`);
  }
  return entry.config;
}

export function getAllIndustries(): string[] {
  const set = new Set<string>();
  for (const entry of Object.values(templateRegistry)) {
    for (const industry of entry.industries) {
      set.add(industry);
    }
  }
  return Array.from(set).sort();
}
