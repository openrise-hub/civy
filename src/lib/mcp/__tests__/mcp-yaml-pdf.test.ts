import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as MCP_POST } from "@/app/api/mcp/route";
import { buildLivePreviewResume } from "@/app/(protected)/onboarding/preview-builder";
import { DEFAULT_TEMPLATE } from "@/constants/limits";
import { hashTokenSecret } from "@/lib/api/personal-token";
import { resetRateLimits } from "@/lib/api/rate-limit";
import { parseYamlToResumePayload, serializeResumeToDeclarativeYaml } from "@/lib/mcp/declarative-yaml";
import { createDefaultMetadata, createResumeId } from "@/lib/resumes/defaults";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const USER_ID = "11111111-1111-4111-8111-111111111111";
const RESUME_ID = "22222222-2222-4222-8222-222222222222";
const CREATED_ID = "44444444-4444-4444-8444-444444444444";
const RAW_SECRET = "d".repeat(48);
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
  resumeCount: number;
  existingRow: Record<string, unknown>;
  lastInsertPayload: Record<string, unknown> | null;
  lastUpdatePayload: Record<string, unknown> | null;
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
          single: () =>
            Promise.resolve({
              data: { id: CREATED_ID, title: payload.title, is_public: false, slug: null, data: payload.data },
              error: null,
            }),
        }),
      };
    },
    update: (payload: Record<string, unknown>) => {
      state.lastUpdatePayload = payload;
      return builder;
    },
    eq: () => (headCount ? { is: () => Promise.resolve({ count: state.resumeCount, error: null }) } : builder),
    is: () => builder,
    maybeSingle: () =>
      table === "profiles"
        ? Promise.resolve({ data: { is_premium: true }, error: null })
        : Promise.resolve({ data: null, error: null }),
    single: () =>
      Promise.resolve({
        data: state.lastUpdatePayload
          ? { ...state.existingRow, ...state.lastUpdatePayload }
          : state.existingRow,
        error: null,
      }),
  };
  return builder;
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

describe("Carbon default template & declarative YAML-to-PDF MCP tools", () => {
  let state: MockState;

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimits();
    process.env.NEXT_PUBLIC_CIVY_EDITION = "cloud";
    state = {
      resumeCount: 1,
      lastInsertPayload: null,
      lastUpdatePayload: null,
      existingRow: {
        id: RESUME_ID,
        title: "Existing Engineer CV",
        is_public: false,
        slug: null,
        data: {
          metadata: {
            ...createDefaultMetadata("carbon"),
            sharePrivacy: { passcodeHash: "salt:keepme", reviewToken: "keep-review" },
          },
          personal: { fullName: "Linus Dev", details: [] },
          sections: [],
          reviewNotes: [{ id: "r1", sectionTitle: "Summary", authorName: "K", comment: "Good", createdAt: "2026-01-01" }],
        },
      },
    };
    mockFrom.mockImplementation((table: string) => makeChain(state, table));
    mockGetUserById.mockResolvedValue({
      data: { user: { id: USER_ID, app_metadata: { civy_api_token_hash: STORED_HASH } } },
      error: null,
    });
  });

  it("defaults new resumes and onboarding previews to the Carbon dark engineering template", () => {
    expect(DEFAULT_TEMPLATE).toBe("carbon");
    expect(createDefaultMetadata().template).toBe("carbon");
    const preview = buildLivePreviewResume({
      personal: {
        fullName: "Maria Garcia",
        email: "",
        phone: "",
        linkedin: "",
        website: "",
        industryValue: "",
        industrySearch: "",
        jobTitleValue: "",
        jobTitleSearch: "",
        jobTitleTyped: "",
        locationValue: "",
        locationSearch: "",
        locationTyped: "",
      },
      noExperience: false,
      experience: [],
      projectDescription: "",
      education: [],
      keySkills: "",
    });
    expect(preview.metadata.template).toBe("carbon");
  });

  it("round-trips resumes through clean zero-UUID declarative YAML with design overrides", () => {
    const hydrated = hydrateResumeFromRecord({
      id: RESUME_ID,
      title: "Senior Systems Engineer",
      isPublic: false,
      data: {
        metadata: createDefaultMetadata("carbon"),
        personal: {
          fullName: "Alan Turing",
          jobTitle: "Principal Systems Engineer",
          details: [
            { id: createResumeId(), visible: true, type: "email", value: "alan@bletchley.org" },
            { id: createResumeId(), visible: true, type: "link", value: { label: "GitHub", url: "https://github.com/alan" } },
          ],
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
                { id: createResumeId(), visible: true, type: "heading", value: "Chief Cryptanalyst" },
                { id: createResumeId(), visible: true, type: "sub-heading", value: "GC&CS" },
                { id: createResumeId(), visible: true, type: "date-range", value: { startDate: "1939-09", endDate: "1945-05" } },
                { id: createResumeId(), visible: true, type: "description", value: "- Built bombe electromechanical solver." },
              ],
            },
          },
        ],
      },
    });

    const yamlText = serializeResumeToDeclarativeYaml(hydrated);
    expect(yamlText).toContain("theme: carbon");
    expect(yamlText).not.toContain(RESUME_ID);
    expect(yamlText).not.toContain("visible:");

    const parsed = parseYamlToResumePayload(yamlText);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.data.metadata.template).toBe("carbon");
      expect(parsed.payload.data.personal.fullName).toBe("Alan Turing");
    }
  });

  it("renders YAML directly to binary PDF via render_yaml_to_pdf and preserves privacy on update", async () => {
    const yaml = [
      "cv:",
      "  name: Margaret Hamilton",
      "  headline: Flight Software Director",
      "  email: margaret@apollo.dev",
      "  sections:",
      "    Experience:",
      "      - position: Director of Software Engineering",
      "        company: MIT Instrumentation Lab",
      "        start_date: 1965-01",
      "        highlights:",
      "          - Designed asynchronous priority scheduling for Apollo guidance.",
      "design:",
      "  theme: carbon",
      "  density: compact",
      "  colors:",
      "    accent: '#0B1215'",
    ].join("\n");

    const createRes = await rpc("tools/call", {
      name: "render_yaml_to_pdf",
      arguments: { yaml, includeBase64: true },
    });
    const createdResult = createRes.json.result as {
      content: { text?: string; resource?: { mimeType: string; blob: string } }[];
    };
    const meta = JSON.parse(createdResult.content[0]?.text ?? "{}") as {
      resumeId: string;
      template: string;
      sizeBytes: number;
    };
    expect(meta.resumeId).toBe(CREATED_ID);
    expect(meta.template).toBe("carbon");
    expect(meta.sizeBytes).toBeGreaterThan(500);
    expect(createdResult.content[1]?.resource?.mimeType).toBe("application/pdf");
    expect(
      Buffer.from(createdResult.content[1]?.resource?.blob ?? "", "base64")
        .subarray(0, 5)
        .toString("ascii"),
    ).toBe("%PDF-");

    const updateRes = await rpc("tools/call", {
      name: "render_yaml_to_pdf",
      arguments: { resumeId: RESUME_ID, yaml },
    });
    expect((updateRes.json.result as { isError?: boolean }).isError).not.toBe(true);
    const updatedData = state.lastUpdatePayload?.data as {
      metadata: { sharePrivacy: { passcodeHash: string } };
      reviewNotes: unknown[];
    };
    expect(updatedData.metadata.sharePrivacy.passcodeHash).toBe("salt:keepme");
    expect(updatedData.reviewNotes).toHaveLength(1);

    const badYaml = yaml.replace("margaret@apollo.dev", "margaret@apollo.dev\n  website: javascript:alert(1)");
    const badRes = await rpc("tools/call", {
      name: "render_yaml_to_pdf",
      arguments: { yaml: badYaml },
    });
    expect((badRes.json.result as { isError?: boolean }).isError).toBe(true);

    const schemaRes = await rpc("resources/read", { uri: "civy://schema/yaml" });
    const schemaText =
      (schemaRes.json.result as { contents: { text: string; mimeType: string }[] }).contents[0]?.text ?? "";
    expect(schemaText).toContain("theme: carbon");
  });
});
