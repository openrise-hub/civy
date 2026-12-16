import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "@/app/api/mcp/route";
import { hashTokenSecret } from "@/lib/api/personal-token";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import { isPublicPath } from "@/proxy";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const USER_ID = "11111111-1111-4111-8111-111111111111";
const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const RAW_SECRET = "a".repeat(48);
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

interface QueryState {
  isPremium: boolean;
  resumeCount: number;
  rows: Record<string, unknown>[];
  slugExists: boolean;
  insertError: { code?: string; message: string } | null;
  lastInsertPayload: Record<string, unknown> | null;
  lastUpdatePayload: Record<string, unknown> | null;
  eqFilters: Record<string, unknown>;
}

function makeChain(state: QueryState, table: string): Record<string, unknown> {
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
          single: () => {
            if (state.insertError) return Promise.resolve({ data: null, error: state.insertError });
            return Promise.resolve({
              data: {
                id: RESUME_ID,
                title: payload.title,
                updated_at: "2026-12-15T00:00:00.000Z",
                is_public: payload.is_public ?? false,
                slug: payload.slug ?? null,
                data: payload.data,
              },
              error: null,
            });
          },
        }),
      };
    },
    update: (payload: Record<string, unknown>) => {
      state.lastUpdatePayload = payload;
      return builder;
    },
    eq: (col: string, val: unknown) => {
      state.eqFilters[col] = val;
      if (headCount) {
        return {
          is: () => Promise.resolve({ count: state.resumeCount, error: null }),
        };
      }
      return builder;
    },
    neq: () => builder,
    is: () => builder,
    order: () => builder,
    limit: () => Promise.resolve({ data: state.rows, error: null }),
    maybeSingle: () => {
      if (table === "profiles") {
        return Promise.resolve({ data: { is_premium: state.isPremium }, error: null });
      }
      return Promise.resolve({ data: state.slugExists ? { id: "other-id" } : null, error: null });
    },
    single: () => {
      if (state.rows.length === 0) {
        return Promise.resolve({ data: null, error: { message: "postgres internal detail" } });
      }
      const base = state.rows[0];
      const merged = state.lastUpdatePayload ? { ...base, ...state.lastUpdatePayload } : base;
      return Promise.resolve({ data: merged, error: null });
    },
  };
  return builder;
}

function makeSampleRow(): Record<string, unknown> {
  const metadata = {
    ...createDefaultMetadata("modern"),
    sharePrivacy: {
      hideEmail: true,
      passcodeHash: "salt:supersecrethash",
      reviewToken: "secret-review-token",
    },
  };
  return {
    id: RESUME_ID,
    title: "Ada Lovelace Resume",
    updated_at: "2026-12-15T00:00:00.000Z",
    is_public: false,
    slug: null,
    data: {
      metadata,
      personal: {
        fullName: "Ada Lovelace",
        jobTitle: "Mathematician",
        details: [{ id: createResumeId(), visible: true, type: "email", value: "ada@example.com" }],
      },
      sections: [
        {
          id: createResumeId(),
          title: "Experience",
          visible: true,
          content: {
            id: createResumeId(),
            layout: "list",
            items: [{ id: createResumeId(), visible: true, type: "heading", value: "Lead Architect" }],
          },
        },
      ],
      reviewNotes: [{ id: "n1", sectionTitle: "Summary", authorName: "Bob", comment: "Strong", createdAt: "2026-01-01" }],
    },
  };
}

function makeMcpRequest(body: unknown, token: string | null = VALID_TOKEN, extraHeaders: Record<string, string> = {}): Request {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    ...extraHeaders,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request("http://localhost:3000/api/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function callTool(name: string, args: Record<string, unknown> = {}) {
  const res = await POST(
    makeMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  );
  const json = (await res.json()) as {
    result?: { isError?: boolean; content: { type: string; text: string }[] };
    error?: { message: string };
  };
  return { status: res.status, json };
}

describe("Civy remote MCP server", () => {
  let state: QueryState;

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    process.env.NEXT_PUBLIC_CIVY_EDITION = "cloud";
    state = {
      isPremium: true,
      resumeCount: 1,
      rows: [makeSampleRow()],
      slugExists: false,
      insertError: null,
      lastInsertPayload: null,
      lastUpdatePayload: null,
      eqFilters: {},
    };
    mockFrom.mockImplementation((table: string) => makeChain(state, table));
    mockGetUserById.mockResolvedValue({
      data: { user: { id: USER_ID, app_metadata: { civy_api_token_hash: STORED_HASH } } },
      error: null,
    });
  });

  it("whitelists /api/mcp in proxy public API paths", () => {
    expect(isPublicPath("/api/mcp")).toBe(true);
  });

  it("returns 401 without leaking raw token or stored hash when bearer auth fails", async () => {
    const badSecret = "b".repeat(48);
    const res = await POST(makeMcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize" }, `cvy_${USER_ID}.${badSecret}`));
    const bodyText = await res.text();
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toBe('Bearer realm="civy-mcp"');
    expect(bodyText).not.toContain(badSecret);
    expect(bodyText).not.toContain(STORED_HASH);
  });

  it("blocks Free tier accounts with 403 upgrade payload and allows Community Edition", async () => {
    state.isPremium = false;

    const cloudRes = await POST(
      makeMcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    );
    const cloudBody = (await cloudRes.json()) as { error: string; upgradeUrl: string };
    expect(cloudRes.status).toBe(403);
    expect(cloudBody.upgradeUrl).toContain("/upgrade");

    process.env.NEXT_PUBLIC_CIVY_EDITION = "community";
    const communityRes = await POST(
      makeMcpRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    );
    expect(communityRes.status).toBe(200);
  });

  it("enforces 405 on GET/DELETE, 413 on oversized bodies, and 429 rate limiting", async () => {
    const getRes = GET();
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get("Allow")).toBe("POST");
    expect(DELETE().status).toBe(405);

    const bigRes = await POST(
      makeMcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" }, VALID_TOKEN, {
        "Content-Length": "250000",
      }),
    );
    expect(bigRes.status).toBe(413);

    let lastStatus = 200;
    for (let i = 0; i < 61; i += 1) {
      const r = await POST(makeMcpRequest({ jsonrpc: "2.0", id: i + 1, method: "tools/list" }));
      lastStatus = r.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("handles initialize and lists all 7 MCP tools", async () => {
    const initRes = await POST(
      makeMcpRequest({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "vitest-client", version: "1.0.0" },
        },
      }),
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as { result: { serverInfo: { name: string } } };
    expect(initJson.result.serverInfo.name).toBe("civy");

    const listRes = await POST(makeMcpRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" }));
    const listJson = (await listRes.json()) as { result: { tools: { name: string }[] } };
    const names = listJson.result.tools.map((t) => t.name);
    expect(names).toEqual([
      "list_templates",
      "list_resumes",
      "get_resume",
      "check_readiness",
      "export_resume_pdf",
      "list_career_ledger",
      "create_resume",
      "update_resume",
      "publish_resume",
      "tailor_resume_for_job",
      "render_yaml_to_pdf",
      "log_career_milestone",
      "compile_cv_for_role",
    ]);
  });

  it("filters list_templates by industry and lists scoped user resumes", async () => {
    const tpl = await callTool("list_templates", { industry: "Engineering" });
    expect(tpl.status).toBe(200);
    const parsedTpl = JSON.parse(tpl.json.result?.content[0]?.text ?? "{}") as { total: number };
    expect(parsedTpl.total).toBeGreaterThan(0);

    const list = await callTool("list_resumes");
    const parsedList = JSON.parse(list.json.result?.content[0]?.text ?? "{}") as {
      count: number;
      maxResumes: number;
    };
    expect(parsedList.count).toBe(1);
    expect(parsedList.maxResumes).toBe(50);
    expect(state.eqFilters.user_id).toBe(USER_ID);
  });

  it("redacts passcodeHash and reviewToken and returns clean zero-UUID YAML", async () => {
    const res = await callTool("get_resume", { resumeId: RESUME_ID, format: "yaml" });
    const text = res.json.result?.content[0]?.text ?? "";
    expect(text).not.toContain("supersecrethash");
    expect(text).not.toContain("secret-review-token");
    expect(text).toContain("Ada Lovelace");
    const parsed = JSON.parse(text) as { serialized: string };
    expect(parsed.serialized).toContain("cv:");
    expect(parsed.serialized).toContain("design:");
    expect(parsed.serialized).not.toContain("visible: true");
  });

  it("creates resumes, enforces 50-resume cap, rejects javascript URLs, and hides internal DB errors", async () => {
    const created = await callTool("create_resume", {
      personal: {
        fullName: "Grace Hopper",
        email: "grace@example.com",
        links: [{ label: "GitHub", url: "https://github.com/grace" }],
      },
      style: { template: "swiss", accentColor: "#2563EB", density: "compact" },
    });
    expect(created.json.result?.isError).not.toBe(true);
    expect(state.lastInsertPayload?.user_id).toBe(USER_ID);

    const xss = await callTool("create_resume", {
      personal: {
        fullName: "Bad URL",
        links: [{ label: "Evil", url: "javascript:alert(1)" }],
      },
    });
    expect(xss.json.result?.isError).toBe(true);

    state.insertError = { message: "secret internal pg constraint error" };
    const dbFail = await callTool("create_resume", { personal: { fullName: "Grace Hopper" } });
    expect(dbFail.json.result?.isError).toBe(true);
    expect(dbFail.json.result?.content[0]?.text).not.toContain("secret internal pg");

    state.resumeCount = 50;
    const capped = await callTool("create_resume", { personal: { fullName: "Overflow" } });
    expect(capped.json.result?.isError).toBe(true);
    expect(capped.json.result?.content[0]?.text).toContain("50");
  });

  it("updates resumes while preserving sharePrivacy and reviewNotes, checks readiness, and publishes", async () => {
    const updated = await callTool("update_resume", {
      resumeId: RESUME_ID,
      summary: "Pioneer of computer programming and compiler design.",
    });
    expect(updated.json.result?.isError).not.toBe(true);
    const updatedData = state.lastUpdatePayload?.data as {
      metadata: { sharePrivacy: { passcodeHash: string; reviewToken: string } };
      reviewNotes: unknown[];
    };
    expect(updatedData.metadata.sharePrivacy.passcodeHash).toBe("salt:supersecrethash");
    expect(updatedData.metadata.sharePrivacy.reviewToken).toBe("secret-review-token");
    expect(updatedData.reviewNotes).toHaveLength(1);

    const readiness = await callTool("check_readiness", { resumeId: RESUME_ID });
    const parsedReadiness = JSON.parse(readiness.json.result?.content[0]?.text ?? "{}") as {
      readiness: { completed: number; total: number; percent: number };
    };
    expect(parsedReadiness.readiness.percent).toBeGreaterThan(0);
    expect(parsedReadiness.readiness.completed).toBeGreaterThan(0);
    expect(parsedReadiness.readiness.total).toBe(5);

    const published = await callTool("publish_resume", {
      resumeId: RESUME_ID,
      isPublic: true,
      customSlug: "ada-lovelace",
    });
    const parsedPub = JSON.parse(published.json.result?.content[0]?.text ?? "{}") as {
      isPublic: boolean;
      publicUrl: string;
    };
    expect(parsedPub.isPublic).toBe(true);
    expect(parsedPub.publicUrl).toContain("/p/ada-lovelace");
  });
});
