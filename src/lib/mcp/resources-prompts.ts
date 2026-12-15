import { z } from "zod";
import { ResourceTemplate, type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { isUuid } from "@/lib/resumes/defaults";
import { getResumeForMcp, listResumesForMcp } from "./resume-service";
import { listTemplatesForMcp } from "./template-catalog";

function jsonResourceResult(uri: URL, payload: unknown) {
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: "application/json",
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function registerResources(server: McpServer, userId: string): void {
  server.registerResource(
    "civy-templates",
    "civy://templates",
    {
      title: "Civy Resume Templates",
      description: "Catalog of Civy resume templates, industries, layouts, and color defaults.",
      mimeType: "application/json",
    },
    (uri) => jsonResourceResult(uri, listTemplatesForMcp()),
  );

  server.registerResource(
    "civy-resumes",
    "civy://resumes",
    {
      title: "User Resumes",
      description: "Active resumes owned by the authenticated Civy Pro user.",
      mimeType: "application/json",
    },
    async (uri) => {
      const result = await listResumesForMcp(userId);
      if (!result.ok) throw new Error(result.error);
      return jsonResourceResult(uri, result.data);
    },
  );

  server.registerResource(
    "civy-resume-by-id",
    new ResourceTemplate("civy://resumes/{resumeId}", { list: undefined }),
    {
      title: "Single Resume JSON",
      description: "Read a single Civy resume by UUID with share secrets redacted.",
      mimeType: "application/json",
    },
    async (uri, variables) => {
      const rawId = variables.resumeId;
      const resumeId = Array.isArray(rawId) ? rawId[0] ?? "" : rawId ?? "";
      if (!isUuid(resumeId)) throw new Error("Invalid resume ID");
      const result = await getResumeForMcp(userId, resumeId, "json");
      if (!result.ok) throw new Error(result.error);
      return jsonResourceResult(uri, result.data);
    },
  );
}

function promptMessage(text: string) {
  return {
    messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
  };
}

function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "build_cv_from_notes",
    {
      title: "Build Civy Resume from Notes",
      description: "Guide an AI client to pick a Civy template and build a validated resume.",
      argsSchema: {
        notes: z.string().min(1),
        targetRole: z.string().optional(),
        industry: z.string().optional(),
      },
    },
    ({ notes, targetRole, industry }) =>
      promptMessage(
        [
          "Build a clean, quantified Civy resume using the MCP tools:",
          "1. Call list_templates (filter by industry if provided) and select an appropriate template.",
          "2. Structure the candidate notes into personal info, concise summary, quantified experience bullets, education, and categorized skills.",
          "3. Call create_resume, then run check_readiness to verify all sections are complete.",
          targetRole ? `Target role: ${targetRole}` : "",
          industry ? `Industry: ${industry}` : "",
          `Candidate notes:\n${notes}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
      ),
  );

  server.registerPrompt(
    "tailor_cv_for_jd",
    {
      title: "Tailor Resume for Job Description",
      description: "Analyze keyword gaps against a job description and create a tailored draft.",
      argsSchema: {
        resumeId: z.uuid(),
        jobDescription: z.string().min(1),
        targetRole: z.string().optional(),
      },
    },
    ({ resumeId, jobDescription, targetRole }) =>
      promptMessage(
        [
          `Tailor Civy resume ${resumeId} for the following job description:`,
          "1. Call get_resume to read the baseline experience and skills.",
          "2. Call tailor_resume_for_job with createDraft: true to measure keyword alignment and create an isolated draft.",
          "3. Review missingKeywords and sectionGaps, refine the new draft via update_resume, and verify readiness with check_readiness.",
          targetRole ? `Target role: ${targetRole}` : "",
          `Job description:\n${jobDescription}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
      ),
  );

  server.registerPrompt(
    "audit_cv_readiness",
    {
      title: "Audit Resume Readiness & PDF",
      description: "Audit resume readiness checks, section balance, and verify PDF export.",
      argsSchema: {
        resumeId: z.uuid(),
      },
    },
    ({ resumeId }) =>
      promptMessage(
        [
          `Audit Civy resume ${resumeId}:`,
          "1. Call check_readiness and get_resume.",
          "2. Identify missing essentials, weak bullets without measurable outcomes, or layout overcrowding.",
          "3. Apply targeted improvements with update_resume if needed, then verify output using export_resume_pdf.",
        ].join("\n\n"),
      ),
  );
}

const CIVY_YAML_SCHEMA_DOC = [
  "cv:",
  "  name: Full Name",
  "  headline: Target Job Title",
  "  email: name@example.com",
  "  phone: '+1 555 0100'",
  "  location: City, Country",
  "  website: https://example.com",
  "  links:",
  "    - label: GitHub",
  "      url: https://github.com/username",
  "  sections:",
  "    Summary:",
  "      - Concise engineering summary with measurable scope.",
  "    Experience:",
  "      - position: Senior Software Engineer",
  "        company: Acme Corp",
  "        location: Remote",
  "        start_date: 2022-01",
  "        end_date: Present",
  "        highlights:",
  "          - Reduced p99 latency by 42% across core services.",
  "    Skills:",
  "      - label: Languages",
  "        details: TypeScript, Go, SQL",
  "design:",
  "  theme: carbon",
  "  page_size: a4",
  "  font_family: Inter",
  "  density: balanced",
  "  colors:",
  "    accent: '#0B1215'",
  "    text: '#1E293B'",
  "    page: '#FFFFFF'",
].join("\n");

function registerSchemaResource(server: McpServer): void {
  server.registerResource(
    "civy-yaml-schema",
    "civy://schema/yaml",
    {
      title: "Civy Declarative YAML Schema",
      description: "Editable cv and design YAML structure supported by get_resume, update_resume, and render_yaml_to_pdf.",
      mimeType: "text/yaml",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/yaml",
          text: CIVY_YAML_SCHEMA_DOC,
        },
      ],
    }),
  );
}

export function registerCivyResourcesAndPrompts(server: McpServer, userId: string): void {
  registerResources(server, userId);
  registerSchemaResource(server);
  registerPrompts(server);
}
