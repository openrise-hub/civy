import type { TemplateConfig } from "@/types/template";
import type { Template } from "@/constants/limits";
import { isProTemplate } from "@/constants/limits";
import { carbonTemplate } from "./carbon";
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
import {
  clinicalTemplate,
  cobaltBannerTemplate,
  emeraldAtlasTemplate,
  slateSidebarTemplate,
  vanguardBannerTemplate,
} from "./pro-sidebar-banner";
import {
  atelierTemplate,
  boardroomTemplate,
  chronoLineTemplate,
  monolithMonoTemplate,
  nordicRailTemplate,
  swissTemplate,
} from "./pro-editorial-grid";

export interface TemplateEntry {
  id: Template;
  name: string;
  description: string;
  industries: string[];
  isPro: boolean;
  config: TemplateConfig;
}

function defineEntry(
  id: Template,
  name: string,
  description: string,
  industries: string[],
  config: TemplateConfig,
): TemplateEntry {
  return {
    id,
    name,
    description,
    industries,
    isPro: isProTemplate(id),
    config,
  };
}

export const templateRegistry: Record<Template, TemplateEntry> = {
  carbon: defineEntry(
    "carbon",
    "Carbon",
    "High-contrast obsidian typography, split engineering header, and crisp hairline section dividers built for technical precision.",
    ["Engineering", "Technology", "SaaS", "Startups", "Science", "Research", "Consulting"],
    carbonTemplate,
  ),
  modern: defineEntry(
    "modern",
    "Modern",
    "Crisp single-column layout with cobalt accents, paired heading and date rows, and clean ATS parsing.",
    ["Technology", "Finance", "Consulting", "Healthcare", "Banking", "Insurance", "RealEstate"],
    modernTemplate,
  ),
  classic: defineEntry(
    "classic",
    "Classic",
    "Traditional serif typography with double-rule section dividers, justified copy, and US Letter proportions.",
    ["Legal", "Finance", "Government", "Corporate", "Banking", "Accounting", "HumanResources"],
    classicTemplate,
  ),
  minimal: defineEntry(
    "minimal",
    "Minimal",
    "Monochrome ink, left-aligned masthead, and borderless section headers for maximum content clarity.",
    ["Technology", "Engineering", "Startups", "Design", "SaaS", "Telecommunications", "Ecommerce"],
    minimalTemplate,
  ),
  professional: defineEntry(
    "professional",
    "Professional",
    "Two-column split header pairing name and role on the left with aligned contact metadata on the right.",
    ["Consulting", "Management", "Sales", "Business", "Operations", "Marketing", "HumanResources"],
    professionalTemplate,
  ),
  compact: defineEntry(
    "compact",
    "Compact",
    "High-density one-page spacing with tight margins and crisp hierarchy for experienced candidates.",
    ["Technology", "Engineering", "Finance", "Academia", "Science", "Research", "Consulting"],
    compactTemplate,
  ),
  teal: defineEntry(
    "teal",
    "Teal",
    "Split executive header with left-bar teal section accents and balanced technical readability.",
    ["Technology", "Consulting", "Marketing", "Management", "Business", "Operations", "Sales"],
    tealTemplate,
  ),
  warm: defineEntry(
    "warm",
    "Warm",
    "Amber-terracotta palette with centered hairline-flanked section titles and approachable stone ink.",
    ["Design", "Marketing", "CreativeArts", "Education", "Nonprofit", "HumanResources"],
    warmTemplate,
  ),
  academic: defineEntry(
    "academic",
    "Academic",
    "LaTeX-inspired Curriculum Vitae in serif typography with small-caps headers and numbered footers.",
    ["Academia", "Research", "Science", "Education", "Healthcare", "Pharmaceuticals", "Biotech"],
    academicTemplate,
  ),
  swiss: defineEntry(
    "swiss",
    "Swiss Grid",
    "International Typographic Style with a 23% left title rail, sharp crimson rules, and strict grid alignment.",
    ["Design", "Technology", "Startups", "SaaS", "Media", "CreativeArts"],
    swissTemplate,
  ),
  "slate-sidebar": defineEntry(
    "slate-sidebar",
    "Slate Sidebar",
    "Deep obsidian left sidebar anchoring identity, contact info, and skills beside a crisp white main narrative.",
    ["Technology", "Engineering", "Management", "SaaS", "Startups", "Consulting"],
    slateSidebarTemplate,
  ),
  "emerald-atlas": defineEntry(
    "emerald-atlas",
    "Emerald Atlas",
    "Print-friendly soft sage sidebar with forest emerald left-bar headings and structured two-column scanability.",
    ["Technology", "Startups", "SaaS", "Operations", "Business", "Marketing"],
    emeraldAtlasTemplate,
  ),
  "vanguard-banner": defineEntry(
    "vanguard-banner",
    "Vanguard Banner",
    "Full-bleed obsidian masthead with a signature emerald rule above clean, left-bar structured experience blocks.",
    ["Technology", "Leadership", "Startups", "Management", "Executive", "SaaS"],
    vanguardBannerTemplate,
  ),
  "cobalt-banner": defineEntry(
    "cobalt-banner",
    "Cobalt Banner",
    "Royal navy full-width banner header paired with tinted section bands tailored for business and consulting.",
    ["Consulting", "Finance", "Banking", "Sales", "Corporate", "Business", "Management"],
    cobaltBannerTemplate,
  ),
  "nordic-rail": defineEntry(
    "nordic-rail",
    "Nordic Rail",
    "Experience-first 70% main column paired with a cool frost-slate right rail for skills and credentials.",
    ["Design", "Consulting", "Technology", "Marketing", "SaaS", "Operations"],
    nordicRailTemplate,
  ),
  "chrono-line": defineEntry(
    "chrono-line",
    "Chrono Line",
    "Vertical emerald career timeline with dot nodes connecting each milestone and pill-framed section headers.",
    ["Engineering", "Technology", "Startups", "SaaS", "Design", "Telecommunications"],
    chronoLineTemplate,
  ),
  "monolith-mono": defineEntry(
    "monolith-mono",
    "Monolith Mono",
    "Technical specification-sheet grid pairing monospace headings and dates with clean sans body text.",
    ["Engineering", "Technology", "Science", "Research", "SaaS", "Startups"],
    monolithMonoTemplate,
  ),
  boardroom: defineEntry(
    "boardroom",
    "Boardroom",
    "Partner and C-suite standard in classic Georgia serif with oxblood double rules and split masthead.",
    ["Executive", "Legal", "Leadership", "CorporateGovernance", "BoardOfDirectors", "Finance"],
    boardroomTemplate,
  ),
  atelier: defineEntry(
    "atelier",
    "Atelier",
    "Editorial serif display paired with a warm alabaster right rail and bronze accents for brand leaders.",
    ["Design", "CreativeArts", "Fashion", "Media", "Advertising", "Marketing", "Entertainment"],
    atelierTemplate,
  ),
  clinical: defineEntry(
    "clinical",
    "Clinical",
    "Structured cyan-teal header banner with tinted section bands built for medical, biotech, and research CVs.",
    ["Healthcare", "Biotech", "Pharmaceuticals", "Science", "Research", "Academia"],
    clinicalTemplate,
  ),
  creative: defineEntry(
    "creative",
    "Creative Indigo",
    "Deep indigo studio sidebar with violet left-bar headings and diamond bullets for creative portfolios.",
    ["Design", "Marketing", "Media", "CreativeArts", "Entertainment", "Advertising", "Fashion"],
    creativeTemplate,
  ),
  executive: defineEntry(
    "executive",
    "Executive",
    "Senior leadership masthead combining serif headings, burnished gold accents, and disciplined hierarchy.",
    ["Executive", "Management", "Leadership", "CorporateGovernance", "Nonprofit", "BoardOfDirectors"],
    executiveTemplate,
  ),
  dark: defineEntry(
    "dark",
    "Obsidian Dark",
    "True dark-canvas document across live preview and exported PDF with elevated slate header and sky accents.",
    ["Technology", "Design", "Startups", "Media", "Entertainment", "CreativeArts", "SaaS"],
    darkTemplate,
  ),
};

export function getTemplateList(): TemplateEntry[] {
  return Object.values(templateRegistry);
}

export function getTemplateEntry(name: string): TemplateEntry | undefined {
  if (Object.hasOwn(templateRegistry, name)) {
    const key = name as Template;
    return templateRegistry[key];
  }
  return undefined;
}

export function getTemplateConfig(name: string): TemplateConfig {
  const entry = getTemplateEntry(name);
  if (entry) return entry.config;
  throw new Error(`Template "${name}" not found in registry`);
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
