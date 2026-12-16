import { z } from "zod";
import { ALL_TEMPLATES, RESUME_LIMITS } from "@/constants/limits";

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const mcpLinkInputSchema = z.object({
  label: z.string().min(1).max(120),
  url: z.string().min(1).max(2000),
});

export const mcpPersonalInputSchema = z.object({
  fullName: z.string().min(1).max(RESUME_LIMITS.MAX_FULL_NAME),
  jobTitle: z.string().max(RESUME_LIMITS.MAX_JOB_TITLE).optional(),
  email: z.string().max(320).optional(),
  phone: z.string().max(60).optional(),
  location: z.string().max(120).optional(),
  links: z.array(mcpLinkInputSchema).max(6).optional(),
});

export const mcpEntryInputSchema = z.object({
  role: z.string().min(1).max(300),
  company: z.string().max(300).optional(),
  location: z.string().max(120).optional(),
  startDate: z.string().max(60).optional(),
  endDate: z.string().max(60).optional(),
  summary: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD).optional(),
  highlights: z.array(z.string().min(1).max(1000)).max(15).optional(),
  link: mcpLinkInputSchema.optional(),
});

export const mcpEducationInputSchema = z.object({
  degree: z.string().min(1).max(300),
  institution: z.string().max(300).optional(),
  location: z.string().max(120).optional(),
  startDate: z.string().max(60).optional(),
  endDate: z.string().max(60).optional(),
  details: z.array(z.string().min(1).max(500)).max(10).optional(),
});

export const mcpSkillGroupInputSchema = z.object({
  category: z.string().max(120).optional(),
  items: z.array(z.string().min(1).max(80)).min(1).max(50),
});

export const mcpCustomSectionInputSchema = z.object({
  title: z.string().min(1).max(RESUME_LIMITS.MAX_SECTION_TITLE),
  layout: z.enum(["list", "grid", "inline"]).optional(),
  entries: z.array(mcpEntryInputSchema).max(25).optional(),
  tags: z.array(z.string().min(1).max(80)).max(50).optional(),
  text: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD).optional(),
});

export const mcpStyleInputSchema = z.object({
  template: z.enum(ALL_TEMPLATES).optional(),
  fontFamily: z.enum(["Inter", "Helvetica", "Georgia", "Times New Roman"]).optional(),
  fontSize: z.enum(["sm", "md", "lg"]).optional(),
  density: z.enum(["compact", "balanced", "spacious"]).optional(),
  pageSize: z.enum(["us-letter", "a4"]).optional(),
  accentColor: hexColorSchema.optional(),
  textColor: hexColorSchema.optional(),
  pageColor: hexColorSchema.optional(),
  sidebarColor: hexColorSchema.optional(),
});

export const listTemplatesShape = {
  industry: z.string().max(80).optional(),
};

export const listResumesShape = {};

export const getResumeShape = {
  resumeId: z.uuid(),
  format: z.enum(["json", "yaml"]).optional(),
};

export const createResumeShape = {
  title: z.string().min(1).max(100).optional(),
  personal: mcpPersonalInputSchema.optional(),
  summary: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD).optional(),
  experience: z.array(mcpEntryInputSchema).max(25).optional(),
  education: z.array(mcpEducationInputSchema).max(15).optional(),
  skills: z.array(mcpSkillGroupInputSchema).max(15).optional(),
  projects: z.array(mcpEntryInputSchema).max(20).optional(),
  customSections: z.array(mcpCustomSectionInputSchema).max(15).optional(),
  style: mcpStyleInputSchema.optional(),
  sourceText: z.string().min(1).max(150_000).optional(),
  sourceFormat: z.enum(["yaml", "json"]).optional(),
  isPublic: z.boolean().optional(),
  customSlug: z.string().min(3).max(48).optional(),
};

export const updateResumeShape = {
  resumeId: z.uuid(),
  title: z.string().min(1).max(100).optional(),
  personal: mcpPersonalInputSchema.optional(),
  summary: z.string().max(RESUME_LIMITS.MAX_TEXT_FIELD).optional(),
  experience: z.array(mcpEntryInputSchema).max(25).optional(),
  education: z.array(mcpEducationInputSchema).max(15).optional(),
  skills: z.array(mcpSkillGroupInputSchema).max(15).optional(),
  projects: z.array(mcpEntryInputSchema).max(20).optional(),
  customSections: z.array(mcpCustomSectionInputSchema).max(15).optional(),
  style: mcpStyleInputSchema.optional(),
  sourceText: z.string().min(1).max(150_000).optional(),
  sourceFormat: z.enum(["yaml", "json"]).optional(),
};

export const checkReadinessShape = {
  resumeId: z.uuid(),
};

export const publishResumeShape = {
  resumeId: z.uuid(),
  isPublic: z.boolean(),
  customSlug: z.string().min(3).max(48).optional(),
};

export const exportResumePdfShape = {
  resumeId: z.uuid(),
  includeBase64: z.boolean().optional(),
};

export const tailorResumeShape = {
  resumeId: z.uuid(),
  jobDescription: z.string().min(40).max(15_000),
  targetRole: z.string().max(100).optional(),
  createDraft: z.boolean().optional(),
};

export const renderYamlToPdfShape = {
  yaml: z.string().min(1).max(150_000),
  resumeId: z.uuid().optional(),
  title: z.string().min(1).max(100).optional(),
  includeBase64: z.boolean().optional(),
};

export const listCareerLedgerShape = {};

export const logCareerMilestoneShape = {
  note: z.string().min(1).max(4000),
  entryId: z.uuid().optional(),
  tags: z.array(z.string().min(1).max(60)).max(20).optional(),
};

export const compileCvForRoleShape = {
  targetRole: z.string().min(2).max(120),
  jobDescription: z.string().max(15_000).optional(),
  template: z.enum(ALL_TEMPLATES).optional(),
  locale: z.string().max(16).optional(),
};

export const createResumeInputSchema = z.object(createResumeShape);
export const updateResumeInputSchema = z.object(updateResumeShape);
export const tailorResumeInputSchema = z.object(tailorResumeShape);
export const renderYamlToPdfInputSchema = z.object(renderYamlToPdfShape);

export type McpCreateResumeInput = z.infer<typeof createResumeInputSchema>;
export type McpUpdateResumeInput = z.infer<typeof updateResumeInputSchema>;
export type McpTailorResumeInput = z.infer<typeof tailorResumeInputSchema>;
export type McpRenderYamlToPdfInput = z.infer<typeof renderYamlToPdfInputSchema>;
export type McpStyleInput = z.infer<typeof mcpStyleInputSchema>;
export type McpPersonalInput = z.infer<typeof mcpPersonalInputSchema>;
export type McpEntryInput = z.infer<typeof mcpEntryInputSchema>;
export type McpEducationInput = z.infer<typeof mcpEducationInputSchema>;
export type McpSkillGroupInput = z.infer<typeof mcpSkillGroupInputSchema>;
export type McpCustomSectionInput = z.infer<typeof mcpCustomSectionInputSchema>;
