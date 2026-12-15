import type { Resume, Section, TagDisplayStyle } from "@/types/resume";
import { createDefaultMetadata } from "@/lib/resumes/defaults";

export interface ShowcaseSectionLabels {
  experience?: string;
  skills?: string;
  coreCraft?: string;
  leadership?: string;
  education?: string;
}

export interface ShowcaseResumeInput {
  fullName: string;
  jobTitle: string;
  experienceBullet: string;
  template: string;
  reversedSections: boolean;
  email?: string | undefined;
  labels?: ShowcaseSectionLabels | undefined;
}

export interface ShowcasePersonaPreset {
  id: "architect" | "engineer" | "finance";
  label: string;
  fullName: string;
  jobTitle: string;
  email: string;
  location: string;
  slug: string;
  companyA: string;
  roleA: string;
  dateA: { startDate: string; endDate?: string };
  bulletA1: string;
  bulletA2: string;
  companyB: string;
  roleB: string;
  dateB: { startDate: string; endDate?: string };
  bulletB1: string;
  school: string;
  degree: string;
  schoolDate: { startDate: string; endDate?: string };
  skillsPrimary: string[];
  skillsSecondary: string[];
}

export const SHOWCASE_DEFAULTS = {
  fullName: "Clara Lindqvist",
  jobTitle: "Principal Product Architect",
  plainBullet: "Built design systems for global teams and improved onboarding flow.",
  polishedBullet:
    "Architected multi-brand design systems across 14 global markets, lifting activation by 38%.",
  template: "carbon",
} as const;

export const SHOWCASE_TEMPLATES = [
  { id: "carbon", label: "Carbon" },
  { id: "executive", label: "Executive" },
  { id: "classic", label: "Classic" },
  { id: "creative", label: "Creative" },
  { id: "minimal", label: "Minimal" },
] as const;

export const PHONE_SHOWCASE_TEMPLATE_IDS = ["modern", "executive", "classic", "minimal"] as const;

export const PHONE_COMPARE_TEMPLATE_IDS = ["modern", "executive", "classic", "minimal", "carbon"] as const;

export const SHOWCASE_PERSONAS: readonly ShowcasePersonaPreset[] = [
  {
    id: "architect",
    label: "Product Architect",
    fullName: "Clara Lindqvist",
    jobTitle: "Principal Product Architect",
    email: "clara@lindqvist.design",
    location: "Zurich, Switzerland",
    slug: "civy.live/p/clara",
    companyA: "Atelier Nord",
    roleA: "Lead Product Designer",
    dateA: { startDate: "2022-03" },
    bulletA1: SHOWCASE_DEFAULTS.polishedBullet,
    bulletA2: "Partnered with 18 engineers to cut UI release cycles from 3 weeks to 2 days",
    companyB: "Helvetia Digital",
    roleB: "Senior UX Engineer",
    dateB: { startDate: "2019-06", endDate: "2022-02" },
    bulletB1: "Designed multilingual web publishing workflows shipped across 9 locales",
    school: "ETH Zurich",
    degree: "M.A. Interaction Design",
    schoolDate: { startDate: "2017-09", endDate: "2019-05" },
    skillsPrimary: ["Design Systems", "TypeScript", "React", "Typography"],
    skillsSecondary: ["Architecture", "ATS Strategy", "Product Vision"],
  },
  {
    id: "engineer",
    label: "Staff Engineer",
    fullName: "Mateo Alvarez",
    jobTitle: "Staff Distributed Systems Engineer",
    email: "mateo@alvarez.dev",
    location: "Madrid, Spain",
    slug: "civy.live/p/mateo",
    companyA: "Vektor Cloud",
    roleA: "Staff Infrastructure Engineer",
    dateA: { startDate: "2023-01" },
    bulletA1: "Cut p99 document rendering latency from 420ms to 38ms across 4 edge regions",
    bulletA2: "Led PostgreSQL partitioning migration serving 140M daily queries with zero downtime",
    companyB: "Kinetix Pay",
    roleB: "Senior Backend Engineer",
    dateB: { startDate: "2019-08", endDate: "2022-12" },
    bulletB1: "Built idempotent settlement ledger processing $1.2B annual payment volume",
    school: "Universidad Politecnica de Madrid",
    degree: "B.S. Computer Science",
    schoolDate: { startDate: "2015-09", endDate: "2019-06" },
    skillsPrimary: ["Rust", "Go", "PostgreSQL", "TypeScript"],
    skillsSecondary: ["Kubernetes", "gRPC", "Observability"],
  },
  {
    id: "finance",
    label: "Finance Director",
    fullName: "Nadia Beaumont",
    jobTitle: "VP of Strategic Finance",
    email: "nadia@beaumont-advisory.com",
    location: "New York, NY",
    slug: "civy.live/p/nadia",
    companyA: "Mercer & Sterling",
    roleA: "Director of FP&A",
    dateA: { startDate: "2021-04" },
    bulletA1: "Directed annual operating model for $480M SaaS portfolio across 6 business units",
    bulletA2: "Automated board reporting workflows, cutting close cycle time from 11 days to 4",
    companyB: "Northbridge Capital",
    roleB: "Senior Financial Analyst",
    dateB: { startDate: "2017-07", endDate: "2021-03" },
    bulletB1: "Built cohort unit-economics models supporting $95M Series C financing round",
    school: "University of Pennsylvania",
    degree: "B.S. Economics (Wharton)",
    schoolDate: { startDate: "2013-09", endDate: "2017-05" },
    skillsPrimary: ["FP&A", "SaaS Metrics", "M&A Modeling", "Capital Allocation"],
    skillsSecondary: ["SQL", "Board Reporting", "Treasury"],
  },
];

function buildExperienceSection(
  experienceBullet: string,
  preset: ShowcasePersonaPreset,
  title = "Experience",
): Section {
  return {
    id: "sec-experience",
    title,
    visible: true,
    content: {
      id: "content-exp",
      layout: "list",
      items: [
        { id: "exp-h1", visible: true, type: "heading", value: preset.companyA },
        { id: "exp-s1", visible: true, type: "sub-heading", value: preset.roleA },
        {
          id: "exp-d1",
          visible: true,
          type: "date-range",
          value: preset.dateA,
        },
        {
          id: "exp-b1",
          visible: true,
          type: "description",
          value: `- ${experienceBullet || SHOWCASE_DEFAULTS.plainBullet}\n- ${preset.bulletA2}`,
        },
        { id: "exp-h2", visible: true, type: "heading", value: preset.companyB },
        { id: "exp-s2", visible: true, type: "sub-heading", value: preset.roleB },
        {
          id: "exp-d2",
          visible: true,
          type: "date-range",
          value: preset.dateB,
        },
        {
          id: "exp-b2",
          visible: true,
          type: "description",
          value: `- ${preset.bulletB1}`,
        },
      ],
    },
  };
}

interface TemplateSkillStyle {
  display: TagDisplayStyle;
  layout: Section["content"]["layout"];
  columns: number;
}

const DEFAULT_SKILL_STYLE: TemplateSkillStyle = {
  display: "pill",
  layout: "grid",
  columns: 2,
};

const TEMPLATE_SKILL_STYLES: Record<string, TemplateSkillStyle> = {
  carbon: { display: "text", layout: "list", columns: 1 },
  modern: { display: "pill", layout: "grid", columns: 2 },
  classic: { display: "sep", layout: "list", columns: 1 },
  minimal: { display: "text", layout: "list", columns: 1 },
  professional: { display: "dot", layout: "grid", columns: 2 },
  creative: { display: "badge", layout: "grid", columns: 2 },
  executive: { display: "soft", layout: "grid", columns: 2 },
  academic: { display: "compact", layout: "list", columns: 1 },
  teal: { display: "outline", layout: "grid", columns: 2 },
  compact: { display: "compact", layout: "grid", columns: 2 },
  warm: { display: "block", layout: "grid", columns: 2 },
};

function buildSkillsSection(
  preset: ShowcasePersonaPreset,
  templateId: string,
  labels?: ShowcaseSectionLabels,
): Section {
  const skillStyle = TEMPLATE_SKILL_STYLES[templateId] ?? DEFAULT_SKILL_STYLE;

  return {
    id: "sec-skills",
    title: labels?.skills ?? "Skills",
    visible: true,
    content: {
      id: "content-skills",
      layout: skillStyle.layout,
      columns: skillStyle.columns,
      items: [
        {
          id: "sk-1",
          visible: true,
          type: "tags",
          value: { name: labels?.coreCraft ?? "Core Craft", items: preset.skillsPrimary, display: skillStyle.display },
        },
        {
          id: "sk-2",
          visible: true,
          type: "tags",
          value: { name: labels?.leadership ?? "Leadership", items: preset.skillsSecondary, display: skillStyle.display },
        },
      ],
    },
  };
}

function buildEducationSection(preset: ShowcasePersonaPreset, title = "Education"): Section {
  return {
    id: "sec-education",
    title,
    visible: true,
    content: {
      id: "content-edu",
      layout: "list",
      items: [
        { id: "edu-h1", visible: true, type: "heading", value: preset.school },
        { id: "edu-s1", visible: true, type: "sub-heading", value: preset.degree },
        { id: "edu-d1", visible: true, type: "date-range", value: preset.schoolDate },
      ],
    },
  };
}

const FALLBACK_PRESET: ShowcasePersonaPreset = {
  id: "architect",
  label: "Product Architect",
  fullName: SHOWCASE_DEFAULTS.fullName,
  jobTitle: SHOWCASE_DEFAULTS.jobTitle,
  email: "clara@lindqvist.design",
  location: "Zurich, Switzerland",
  slug: "civy.live/p/clara",
  companyA: "Atelier Nord",
  roleA: "Lead Product Designer",
  dateA: { startDate: "2022-03" },
  bulletA1: SHOWCASE_DEFAULTS.polishedBullet,
  bulletA2: "Partnered with 18 engineers to cut UI release cycles from 3 weeks to 2 days",
  companyB: "Helvetia Digital",
  roleB: "Senior UX Engineer",
  dateB: { startDate: "2019-06", endDate: "2022-02" },
  bulletB1: "Designed multilingual web publishing workflows shipped across 9 locales",
  school: "ETH Zurich",
  degree: "M.A. Interaction Design",
  schoolDate: { startDate: "2017-09", endDate: "2019-05" },
  skillsPrimary: ["Design Systems", "TypeScript", "React", "Typography"],
  skillsSecondary: ["Architecture", "ATS Strategy", "Product Vision"],
};

function resolveActivePreset(personaId: ShowcasePersonaPreset["id"]): ShowcasePersonaPreset {
  return SHOWCASE_PERSONAS.find((p) => p.id === personaId) ?? SHOWCASE_PERSONAS[0] ?? FALLBACK_PRESET;
}

export function buildShowcaseResume(
  input: ShowcaseResumeInput,
  personaId: ShowcasePersonaPreset["id"] = "architect",
): Resume {
  const activePreset = resolveActivePreset(personaId);
  const metadata = createDefaultMetadata(input.template);
  metadata.showFooter = false;
  metadata.showTopNote = false;

  const experienceSection = buildExperienceSection(
    input.experienceBullet,
    activePreset,
    input.labels?.experience,
  );
  const skillsSection = buildSkillsSection(activePreset, input.template, input.labels);
  const educationSection = buildEducationSection(activePreset, input.labels?.education);
  const sections = input.reversedSections
    ? [skillsSection, experienceSection, educationSection]
    : [experienceSection, skillsSection, educationSection];

  return {
    id: "showcase-resume",
    userId: "showcase",
    isPublic: true,
    title: activePreset.fullName,
    personal: {
      fullName: input.fullName || activePreset.fullName,
      jobTitle: input.jobTitle || activePreset.jobTitle,
      details: [
        {
          id: "det-email",
          visible: true,
          type: "email",
          value: input.email?.trim() ? input.email.trim() : activePreset.email,
        },
        { id: "det-loc", visible: true, type: "location", value: activePreset.location },
        {
          id: "det-link",
          visible: true,
          type: "link",
          value: { label: activePreset.slug, url: "https://civy.live" },
        },
      ],
    },
    sections,
    metadata,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}
