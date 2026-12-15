import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as MCP_POST } from "@/app/api/mcp/route";
import { GET as PDF_GET } from "@/app/api/v1/resumes/[id]/pdf/route";
import { hashTokenSecret } from "@/lib/api/personal-token";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { buildMcpClientSnippet } from "@/lib/mcp/client-snippets";
import { renderResumePdfBuffer } from "@/lib/mcp/pdf-export";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const USER_ID = "11111111-1111-4111-8111-111111111111";
const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const DRAFT_ID = "33333333-3333-4333-8333-333333333333";
const RAW_SECRET = "c".repeat(48);
const VALID_TOKEN = `cvy_${USER_ID}.${RAW_SECRET}`;
const STORED_HASH = hashTokenSecret(RAW_SECRET);

const mockGetUserById = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    auth: { admin: { getUserById: mockGetUserById } },
    from: mockFrom,
  })),
}));

interface MockState {
  isPremium: boolean;
  resumeCount: number;
  rows: Record<string, unknown>[];
  lastInsertPayload: Record<string, unknown> | null;
}

function makeChain(state: MockState, table: string): Record<string, unknown> {
  let headCount = false;
  const builder: Record<string, unknown> = {
    select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
      headCount = Boolean(opts?.head);
      return builder;
    },
    insert: (payload: Record<string, unknown>) => {
      state.lastInsertPayload = payload;
      return {
        select: () => ({
          single: () => Promise.resolve({ data: { id: DRAFT_ID }, error: null }),
        }),
      };
    },
    eq: (_col: string, _val: unknown) => {
      if (headCount) {
        return { is: () => Promise.resolve({ count: state.resumeCount, error: null }) };
      }
      return builder;
    },
    is: () => builder,
    order: () => builder,
    limit: () => Promise.resolve({ data: state.rows, error: null }),
    maybeSingle: () =>
      table === "profiles"
        ? Promise.resolve({ data: { is_premium: state.isPremium }, error: null })
        : Promise.resolve({ data: null, error: null }),
    single: () =>
      state.rows[0]
        ? Promise.resolve({ data: state.rows[0], error: null })
        : Promise.resolve({ data: null, error: { message: "not found" } }),
  };
  return builder;
}

function makeSampleRow(): Record<string, unknown> {
  return {
    id: RESUME_ID,
    title: "Grace Hopper CV",
    updated_at: "2026-12-15T00:00:00.000Z",
    is_public: false,
    slug: null,
    data: {
      metadata: {
        ...createDefaultMetadata("modern"),
        sharePrivacy: {
          hideEmail: true,
          passcodeHash: "salt:topsecrethash",
          reviewToken: "secret-review-token",
        },
      },
      personal: {
        fullName: "Grace Hopper",
        jobTitle: "Staff Compiler Architect",
        details: [{ id: createResumeId(), visible: true, type: "email", value: "grace@example.com" }],
      },
      sections: [
        {
          id: createResumeId(),
          title: "Experience",
          visible: true,
          content: {
            id: createResumeId(),
            layout: "list",
            items: [
              { id: createResumeId(), visible: true, type: "heading", value: "Principal Engineer" },
              {
                id: createResumeId(),
                visible: true,
                type: "description",
                value: "Built TypeScript compiler pipelines reducing latency by 42%.",
              },
            ],
          },
        },
        {
          id: createResumeId(),
          title: "Skills",
          visible: true,
          content: {
            id: createResumeId(),
            layout: "inline",
            items: [
              {
                id: createResumeId(),
                visible: true,
                type: "tags",
                value: { items: ["TypeScript", "Compilers", "Distributed Systems"], display: "pill" },
              },
            ],
          },
        },
      ],
      reviewNotes: [{ id: "n1", sectionTitle: "Summary", authorName: "A", comment: "Note", createdAt: "2026-01-01" }],
    },
  };
}

async function rpc(method: string, params: Record<string, unknown> = {}) {
  const res = await MCP_POST(
    new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${VALID_TOKEN}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  return { status: res.status, json: (await res.json()) as { result?: unknown } };
}

describe("MCP export, tailoring, resources, prompts, and client snippets", () => {
  let state: MockState;

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    process.env.NEXT_PUBLIC_CIVY_EDITION = "cloud";
    state = { isPremium: true, resumeCount: 1, rows: [makeSampleRow()], lastInsertPayload: null };
    mockFrom.mockImplementation((table: string) => makeChain(state, table));
    mockGetUserById.mockResolvedValue({
      data: { user: { id: USER_ID, app_metadata: { civy_api_token_hash: STORED_HASH } } },
      error: null,
    });
  });

  it("renders a real binary PDF buffer via @react-pdf/renderer", async () => {
    const row = makeSampleRow();
    const resume = hydrateResumeFromRecord({
      id: RESUME_ID,
      title: String(row.title),
      isPublic: false,
      data: row.data as Record<string, unknown>,
    });
    const { buffer, filename } = await renderResumePdfBuffer(resume);
    expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(500);
    expect(filename).toBe("Grace_Hopper_Resume.pdf");
  }, 20_000);

  it("serves Pro-gated Bearer PDF downloads and rejects invalid/free/rate-limited callers", async () => {
    const badId = await PDF_GET(new Request("http://localhost:3000/api/v1/resumes/bad/pdf"), {
      params: Promise.resolve({ id: "bad" }),
    });
    expect(badId.status).toBe(400);

    const noAuth = await PDF_GET(new Request(`http://localhost:3000/api/v1/resumes/${RESUME_ID}/pdf`), {
      params: Promise.resolve({ id: RESUME_ID }),
    });
    expect(noAuth.status).toBe(401);

    state.isPremium = false;
    const freeRes = await PDF_GET(
      new Request(`http://localhost:3000/api/v1/resumes/${RESUME_ID}/pdf`, {
        headers: { Authorization: `Bearer ${VALID_TOKEN}` },
      }),
      { params: Promise.resolve({ id: RESUME_ID }) },
    );
    expect(freeRes.status).toBe(403);

    state.isPremium = true;
    const okRes = await PDF_GET(
      new Request(`http://localhost:3000/api/v1/resumes/${RESUME_ID}/pdf`, {
        headers: { Authorization: `Bearer ${VALID_TOKEN}` },
      }),
      { params: Promise.resolve({ id: RESUME_ID }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Content-Type")).toBe("application/pdf");
    const pdfBytes = Buffer.from(await okRes.arrayBuffer());
    expect(pdfBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    let lastStatus = 200;
    for (let i = 0; i < 20; i += 1) {
      const r = await PDF_GET(
        new Request(`http://localhost:3000/api/v1/resumes/${RESUME_ID}/pdf`, {
          headers: { Authorization: `Bearer ${VALID_TOKEN}` },
        }),
        { params: Promise.resolve({ id: RESUME_ID }) },
      );
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("exports resume PDF metadata and embedded blob via export_resume_pdf MCP tool", async () => {
    const res = await rpc("tools/call", {
      name: "export_resume_pdf",
      arguments: { resumeId: RESUME_ID, includeBase64: true },
    });
    const result = res.json.result as {
      content: { type: string; text?: string; resource?: { mimeType: string; blob: string } }[];
    };
    const meta = JSON.parse(result.content[0]?.text ?? "{}") as {
      filename: string;
      downloadUrl: string;
      sizeBytes: number;
    };
    expect(meta.filename).toBe("Grace_Hopper_Resume.pdf");
    expect(meta.downloadUrl).toContain(`/api/v1/resumes/${RESUME_ID}/pdf`);
    expect(meta.sizeBytes).toBeGreaterThan(500);
    expect(result.content[1]?.resource?.mimeType).toBe("application/pdf");
    expect(Buffer.from(result.content[1]?.resource?.blob ?? "", "base64").subarray(0, 5).toString("ascii")).toBe(
      "%PDF-",
    );
  });

  it("analyzes job descriptions and clones private tailored drafts while enforcing 50-resume quota", async () => {
    const jd =
      "Seeking a Staff TypeScript and Distributed Systems Engineer skilled in PostgreSQL, GraphQL, and Kubernetes infrastructure.";
    const res = await rpc("tools/call", {
      name: "tailor_resume_for_job",
      arguments: { resumeId: RESUME_ID, jobDescription: jd, targetRole: "Staff Engineer", createDraft: true },
    });
    const result = res.json.result as { content: { text: string }[] };
    const report = JSON.parse(result.content[0]?.text ?? "{}") as {
      draftResumeId: string;
      matchedKeywords: string[];
      missingKeywords: string[];
      sectionGaps: string[];
      matchScore: number;
    };
    expect(report.draftResumeId).toBe(DRAFT_ID);
    expect(report.matchedKeywords).toContain("typescript");
    expect(report.matchedKeywords).toContain("distributed systems");
    expect(report.missingKeywords).toContain("postgresql");
    expect(report.matchScore).toBeGreaterThan(0);
    expect(state.lastInsertPayload?.is_public).toBe(false);
    const clonedData = state.lastInsertPayload?.data as {
      metadata: { sharePrivacy?: unknown };
      reviewNotes?: unknown;
    };
    expect(clonedData.metadata.sharePrivacy).toBeUndefined();
    expect(clonedData.reviewNotes).toBeUndefined();

    state.resumeCount = 50;
    const capped = await rpc("tools/call", {
      name: "tailor_resume_for_job",
      arguments: { resumeId: RESUME_ID, jobDescription: jd, createDraft: true },
    });
    expect((capped.json.result as { isError?: boolean }).isError).toBe(true);
  });

  it("exposes MCP resources (with redacted privacy tokens) and orchestration prompts", async () => {
    const resList = await rpc("resources/list");
    const resources = (resList.json.result as { resources: { uri: string }[] }).resources.map((r) => r.uri);
    expect(resources).toEqual(["civy://templates", "civy://resumes", "civy://schema/yaml"]);

    const tplList = await rpc("resources/templates/list");
    const templates = (tplList.json.result as { resourceTemplates: { uriTemplate: string }[] }).resourceTemplates;
    expect(templates.map((t) => t.uriTemplate)).toContain("civy://resumes/{resumeId}");

    const readResume = await rpc("resources/read", { uri: `civy://resumes/${RESUME_ID}` });
    const text = (readResume.json.result as { contents: { text: string }[] }).contents[0]?.text ?? "";
    expect(text).toContain("Grace Hopper");
    expect(text).not.toContain("topsecrethash");
    expect(text).not.toContain("secret-review-token");

    const promptList = await rpc("prompts/list");
    const promptNames = (promptList.json.result as { prompts: { name: string }[] }).prompts.map((p) => p.name);
    expect(promptNames).toEqual(["build_cv_from_notes", "tailor_cv_for_jd", "audit_cv_readiness"]);

    const gotPrompt = await rpc("prompts/get", {
      name: "tailor_cv_for_jd",
      arguments: { resumeId: RESUME_ID, jobDescription: "Staff Engineer building distributed cloud databases." },
    });
    const promptText =
      (gotPrompt.json.result as { messages: { content: { text: string } }[] }).messages[0]?.content.text ?? "";
    expect(promptText).toContain(RESUME_ID);
  });

  it("formats ready-to-paste client configs across Claude, Cursor, Windsurf, and JSON", () => {
    const claude = JSON.parse(buildMcpClientSnippet("https://www.civy.live/", "cvy_abc.123", "claude")) as {
      mcpServers: { civy: { type: string; url: string; headers: { Authorization: string } } };
    };
    expect(claude.mcpServers.civy.type).toBe("http");
    expect(claude.mcpServers.civy.url).toBe("https://www.civy.live/api/mcp");
    expect(claude.mcpServers.civy.headers.Authorization).toBe("Bearer cvy_abc.123");

    const windsurf = JSON.parse(buildMcpClientSnippet("https://www.civy.live", null, "windsurf")) as {
      mcpServers: { civy: { serverUrl: string; headers: { Authorization: string } } };
    };
    expect(windsurf.mcpServers.civy.serverUrl).toBe("https://www.civy.live/api/mcp");
    expect(windsurf.mcpServers.civy.headers.Authorization).toBe("Bearer cvy_your_token");

    const generic = JSON.parse(buildMcpClientSnippet("https://www.civy.live", "cvy_abc.123", "json")) as {
      transport: string;
    };
    expect(generic.transport).toBe("streamable-http");
  });
});
