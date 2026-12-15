import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import {
  checkReadinessForMcp,
  createResumeForMcp,
  getResumeForMcp,
  listResumesForMcp,
  publishResumeForMcp,
  updateResumeForMcp,
  type ServiceResult,
} from "./resume-service";
import { listTemplatesForMcp } from "./template-catalog";
import {
  checkReadinessShape,
  createResumeShape,
  getResumeShape,
  listResumesShape,
  listTemplatesShape,
  publishResumeShape,
  updateResumeShape,
} from "./schemas";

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

export function createCivyMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: "civy",
    version: "1.0.0",
  });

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

  return server;
}
