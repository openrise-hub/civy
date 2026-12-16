import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { tailorResumeForJobForMcp } from "./job-tailor";
import {
  compileCvForRoleForMcp,
  listCareerLedgerForMcp,
  logCareerMilestoneForMcp,
} from "./ledger-service";
import { registerCivyResourcesAndPrompts } from "./resources-prompts";
import {
  checkReadinessForMcp,
  createResumeForMcp,
  exportResumePdfForMcp,
  getResumeForMcp,
  listResumesForMcp,
  publishResumeForMcp,
  updateResumeForMcp,
  type ServiceResult,
} from "./resume-service";
import {
  checkReadinessShape,
  compileCvForRoleShape,
  createResumeShape,
  exportResumePdfShape,
  getResumeShape,
  listCareerLedgerShape,
  listResumesShape,
  listTemplatesShape,
  logCareerMilestoneShape,
  publishResumeShape,
  renderYamlToPdfShape,
  tailorResumeShape,
  updateResumeShape,
} from "./schemas";
import { listTemplatesForMcp } from "./template-catalog";
import { renderYamlToPdfForMcp } from "./yaml-pdf-service";

function toolSuccess(payload: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function toolError(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: message }) }],
  };
}

function fromServiceResult<T>(result: ServiceResult<T>): CallToolResult {
  return result.ok ? toolSuccess(result.data) : toolError(result.error);
}

function buildPdfToolResult(
  result: ServiceResult<{ resumeId: string; base64?: string }>,
): CallToolResult {
  if (!result.ok) return toolError(result.error);
  const { base64, ...meta } = result.data;
  if (!base64) return toolSuccess(meta);

  return {
    content: [
      { type: "text", text: JSON.stringify(meta, null, 2) },
      {
        type: "resource",
        resource: {
          uri: `civy://resumes/${meta.resumeId}/export.pdf`,
          mimeType: "application/pdf",
          blob: base64,
        },
      },
    ],
  };
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const WRITE_NON_IDEMPOTENT_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
} as const;

const WRITE_IDEMPOTENT_ANNOTATIONS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

function registerReadTools(server: McpServer, userId: string): void {
  server.registerTool(
    "list_templates",
    {
      title: "List Resume Templates",
      description:
        "List all Civy resume templates, target industries, layout variants, Pro flags, and default color palettes.",
      inputSchema: listTemplatesShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    ({ industry }) => toolSuccess(listTemplatesForMcp(industry)),
  );

  server.registerTool(
    "list_resumes",
    {
      title: "List User Resumes",
      description:
        "List all active resumes belonging to the authenticated Civy Pro user with template, share links, and readiness scores.",
      inputSchema: listResumesShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async () => fromServiceResult(await listResumesForMcp(userId)),
  );

  server.registerTool(
    "get_resume",
    {
      title: "Get Resume",
      description:
        "Fetch a single Civy resume by UUID as structured JSON or YAML along with readiness checks and URLs.",
      inputSchema: getResumeShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ resumeId, format }) =>
      fromServiceResult(await getResumeForMcp(userId, resumeId, format ?? "json")),
  );

  server.registerTool(
    "check_readiness",
    {
      title: "Check Resume Readiness",
      description:
        "Run Civy's deterministic resume readiness analyzer to compute score, word count, section coverage, and missing essentials.",
      inputSchema: checkReadinessShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ resumeId }) => fromServiceResult(await checkReadinessForMcp(userId, resumeId)),
  );

  server.registerTool(
    "export_resume_pdf",
    {
      title: "Export Resume PDF",
      description:
        "Render a Civy resume on the server into a print-ready PDF, returning file metadata, direct downloadUrl, and optional embedded PDF binary resource.",
      inputSchema: exportResumePdfShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ resumeId, includeBase64 }) =>
      buildPdfToolResult(await exportResumePdfForMcp(userId, resumeId, Boolean(includeBase64))),
  );

  server.registerTool(
    "list_career_ledger",
    {
      title: "List Career Memory Ledger",
      description:
        "Read the authenticated user's canonical career entries (roles, projects, education, skills) and timestamped career memories.",
      inputSchema: listCareerLedgerShape,
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async () => fromServiceResult(await listCareerLedgerForMcp(userId)),
  );
}

function registerWriteTools(server: McpServer, userId: string): void {
  server.registerTool(
    "create_resume",
    {
      title: "Create Resume",
      description:
        "Create a new validated Civy resume from semantic fields (personal, summary, experience, education, skills, projects, style) or YAML/JSON sourceText.",
      inputSchema: createResumeShape,
      annotations: WRITE_NON_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await createResumeForMcp(userId, args)),
  );

  server.registerTool(
    "update_resume",
    {
      title: "Update Resume",
      description:
        "Update an existing Civy resume's sections, personal details, template, or accessible styling while preserving existing fields and share privacy settings.",
      inputSchema: updateResumeShape,
      annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await updateResumeForMcp(userId, args)),
  );

  server.registerTool(
    "publish_resume",
    {
      title: "Publish or Unpublish Resume",
      description:
        "Toggle public visibility of a Civy resume and optionally assign a custom vanity share slug.",
      inputSchema: publishResumeShape,
      annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await publishResumeForMcp(userId, args)),
  );

  server.registerTool(
    "tailor_resume_for_job",
    {
      title: "Tailor Resume for Job Description",
      description:
        "Analyze a Civy resume against a job description for keyword coverage and section gaps, with an option to clone a clean private draft ready for edits.",
      inputSchema: tailorResumeShape,
      annotations: WRITE_NON_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await tailorResumeForJobForMcp(userId, args)),
  );

  server.registerTool(
    "render_yaml_to_pdf",
    {
      title: "Render YAML Resume to PDF",
      description:
        "Parse Civy declarative YAML (cv and optional design sections), create or update a saved resume, and render a print-ready PDF in one step.",
      inputSchema: renderYamlToPdfShape,
      annotations: WRITE_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => buildPdfToolResult(await renderYamlToPdfForMcp(userId, args)),
  );

  server.registerTool(
    "log_career_milestone",
    {
      title: "Log Career Milestone",
      description:
        "Append a real achievement, launch metric, or work milestone to the user's continuous Career Memory Ledger.",
      inputSchema: logCareerMilestoneShape,
      annotations: WRITE_NON_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await logCareerMilestoneForMcp(userId, args)),
  );

  server.registerTool(
    "compile_cv_for_role",
    {
      title: "Compile CV From Career Ledger",
      description:
        "Compile a role-targeted Civy resume strictly from the user's Career Memory Ledger and save it to their workspace.",
      inputSchema: compileCvForRoleShape,
      annotations: WRITE_NON_IDEMPOTENT_ANNOTATIONS,
    },
    async (args) => fromServiceResult(await compileCvForRoleForMcp(userId, args)),
  );
}

export function createCivyMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: "civy",
    version: "1.0.0",
  });

  registerReadTools(server, userId);
  registerWriteTools(server, userId);
  registerCivyResourcesAndPrompts(server, userId);

  return server;
}
