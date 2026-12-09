import type { Resume, Section } from "@/types/resume";
import { createDefaultMetadata } from "@/lib/resumes/defaults";

export interface ShowcaseResumeInput {
  fullName: string;
  jobTitle: string;
  experienceBullet: string;
  template: string;
  reversedSections: boolean;
  email?: string;
}

export const SHOWCASE_DEFAULTS = {
  fullName: "Clara Lindqvist",
  jobTitle: "Principal Product Architect",
  plainBullet: "Built design systems for global teams and improved onboarding flow.",
  polishedBullet:
    "Architected multi-brand design systems across 14 global markets, lifting activation by 38%.",
  template: "modern",
} as const;

export const SHOWCASE_TEMPLATES = [
  { id: "modern", label: "Modern" },
  { id: "executive", label: "Executive" },
  { id: "creative", label: "Creative" },
  { id: "teal", label: "Teal" },
  { id: "dark", label: "Dark" },
] as const;

function buildExperienceSection(experienceBullet: string): Section {
  return {
    id: "sec-experience",
    title: "Experience",
    visible: true,
    content: {
      id: "content-exp",
      layout: "list",
      items: [
        { id: "exp-h1", visible: true, type: "heading", value: "Atelier Nord" },
        { id: "exp-s1", visible: true, type: "sub-heading", value: "Lead Product Designer" },
        {
          id: "exp-d1",
          visible: true,
          type: "date-range",
          value: { startDate: "2022-03", endDate: undefined },
        },
        {
          id: "exp-b1",
          visible: true,
          type: "description",
          value: `- ${experienceBullet || SHOWCASE_DEFAULTS.plainBullet}\n- Partnered with 18 engineers to cut UI release cycles from 3 weeks to 2 days`,
        },
        { id: "exp-h2", visible: true, type: "heading", value: "Helvetia Digital" },
        { id: "exp-s2", visible: true, type: "sub-heading", value: "Senior UX Engineer" },
        {
          id: "exp-d2",
          visible: true,
          type: "date-range",
          value: { startDate: "2019-06", endDate: "2022-02" },
        },
        {
          id: "exp-b2",
          visible: true,
          type: "description",
          value: "- Designed multilingual web publishing workflows used in 9 languages",
        },
      ],
    },
  };
}

const SKILLS_SECTION: Section = {
  id: "sec-skills",
  title: "Skills",
  visible: true,
  content: {
    id: "content-skills",
    layout: "grid",
    columns: 2,
    items: [
      {
        id: "sk-1",
        visible: true,
        type: "tags",
        value: {
          name: "Core Craft",
          items: ["Design Systems", "TypeScript", "React", "Typography"],
          display: "pill",
        },
      },
      {
        id: "sk-2",
        visible: true,
        type: "tags",
        value: {
          name: "Leadership",
          items: ["Architecture", "ATS Strategy", "Product Vision"],
          display: "pill",
        },
      },
    ],
  },
};

const EDUCATION_SECTION: Section = {
  id: "sec-education",
  title: "Education",
  visible: true,
  content: {
    id: "content-edu",
    layout: "list",
    items: [
      { id: "edu-h1", visible: true, type: "heading", value: "ETH Zurich" },
      { id: "edu-s1", visible: true, type: "sub-heading", value: "M.A. Interaction Design" },
      {
        id: "edu-d1",
        visible: true,
        type: "date-range",
        value: { startDate: "2017-09", endDate: "2019-05" },
      },
    ],
  },
};

export function buildShowcaseResume(input: ShowcaseResumeInput): Resume {
  const metadata = createDefaultMetadata(input.template);
  metadata.showFooter = false;
  metadata.showTopNote = false;

  const experienceSection = buildExperienceSection(input.experienceBullet);
  const sections = input.reversedSections
    ? [SKILLS_SECTION, experienceSection, EDUCATION_SECTION]
    : [experienceSection, SKILLS_SECTION, EDUCATION_SECTION];

  return {
    id: "showcase-resume",
    userId: "showcase",
    isPublic: true,
    title: "Clara Lindqvist",
    personal: {
      fullName: input.fullName || " ",
      jobTitle: input.jobTitle || " ",
      details: [
        {
          id: "det-email",
          visible: true,
          type: "email",
          value: input.email?.trim() ? input.email.trim() : "clara@lindqvist.design",
        },
        { id: "det-loc", visible: true, type: "location", value: "Zurich, Switzerland" },
        {
          id: "det-link",
          visible: true,
          type: "link",
          value: { label: "civy.live/p/clara", url: "https://civy.live" },
        },
      ],
    },
    sections,
    metadata,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}
