import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Section } from "@/types/resume";
import {
  buildCompiledResumeData,
  extractLedgerEntriesFromOnboarding,
  extractLedgerEntriesFromResumes,
} from "../ledger-extract";
import {
  careerEntryInputSchema,
  careerMemoryInputSchema,
  type CareerEntry,
} from "../ledger-schema";
import { insertCareerMemory, seedEntriesBatch } from "../ledger-store";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const USER_ID = "user-ledger-1";
const ENTRY_ID = "11111111-1111-4111-8111-111111111111";

const mockCompileLedger = vi.fn();
const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn();
const mockEnsureQuota = vi.fn();
const mockResolvePersonal = vi.fn();

vi.mock("@/lib/ai/ledger-compiler", () => ({
  compileLedgerCvForRole: (...args: unknown[]) => mockCompileLedger(...args) as Promise<unknown>,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: mockAdminFrom, rpc: mockAdminRpc }),
}));

vi.mock("@/lib/mcp/resume-queries", () => ({
  ensureResumeQuota: (...args: unknown[]) =>
    mockEnsureQuota(...args) as Promise<{ ok: true; data: true } | { ok: false; error: string }>,
  buildUrls: (resumeId: string) => ({ editorUrl: `https://civy.live/editor/${resumeId}`, publicUrl: null }),
}));

vi.mock("@/lib/profile/personal-profile-store", () => ({
  resolvePersonalDefaults: (...args: unknown[]) => mockResolvePersonal(...args) as Promise<unknown>,
}));

function makeSection(id: string, title: string, items: Section["content"]["items"]): Section {
  return {
    id,
    title,
    visible: true,
    content: { id: `${id}-c`, layout: "list", items },
  };
}

describe("career ledger schemas and extraction", () => {
  it("validates career entry and memory payloads strictly", () => {
    expect(
      careerEntryInputSchema.safeParse({
        kind: "role",
        title: "Staff Engineer",
        organization: "Acme",
        tags: ["Rust"],
        metrics: ["Cut p99 by 60%"],
      }).success,
    ).toBe(true);

    expect(careerEntryInputSchema.safeParse({ kind: "role", title: "   " }).success).toBe(false);
    expect(careerMemoryInputSchema.safeParse({ note: "   " }).success).toBe(false);
  });

  it("extracts deduplicated entries from resumes and onboarding payloads", () => {
    const exp = makeSection("s1", "Experience", [
      { id: "h1", visible: true, type: "heading", value: "Staff Engineer" },
      { id: "sh1", visible: true, type: "sub-heading", value: "Acme" },
      { id: "d1", visible: true, type: "date-range", value: { startDate: "2023", endDate: "Present" } },
      { id: "desc1", visible: true, type: "description", value: "- Led platform scale" },
    ]);
    const extracted = extractLedgerEntriesFromResumes([
      { id: "cv1", title: "CV 1", updatedAt: "2026-10-01", sections: [exp] },
      { id: "cv2", title: "CV 2", updatedAt: "2026-10-02", sections: [exp] },
    ]);
    expect(extracted).toHaveLength(1);
    expect(extracted[0]?.kind).toBe("role");
    expect(extracted[0]?.organization).toBe("Acme");

    const fromOnboarding = extractLedgerEntriesFromOnboarding({
      experience: [{ company: "Nova", title: "Engineer", startDate: "2021-01", endDate: "Present", description: "Built APIs" }],
      noExperience: false,
      projectDescription: "",
      education: [{ degree: "B.S.", field: "CS", institution: "MIT", year: "2020" }],
      keySkills: "TypeScript, Postgres",
    });
    expect(fromOnboarding.map((e) => e.kind)).toEqual(["role", "education", "skill_group"]);
  });

  it("compiles native Civy sections with text tags and target role title", () => {
    const compiled = buildCompiledResumeData(
      {
        summary: "Systems engineer.",
        experience: [{ title: "Principal", organization: "Beta", dateStart: "2022", dateEnd: "Present", bullets: ["Shipped v2"] }],
        skills: ["Go", "PostgreSQL"],
      },
      { fullName: "Carlos Bolivar", details: [] },
      "Staff Platform Engineer",
      "carbon",
    );
    expect(compiled.metadata.template).toBe("carbon");
    expect(compiled.personal.jobTitle).toBe("Staff Platform Engineer");
    const skillsSection = compiled.sections.find((s) => s.title === "Skills");
    const tagItem = skillsSection?.content.items[0];
    expect(tagItem?.type).toBe("tags");
    if (tagItem?.type === "tags") {
      expect(tagItem.value.display).toBe("text");
    }
  });
});

describe("career ledger store and MCP service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verifies entry ownership before inserting a linked memory and deduplicates batch seeds", async () => {
    const foreignChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: null, error: null })),
    };
    const supabaseReject = { from: vi.fn(() => foreignChain) } as unknown as SupabaseClient;

    const denied = await insertCareerMemory(supabaseReject, USER_ID, {
      entryId: ENTRY_ID,
      note: "Shipped release",
      source: "manual",
      tags: [],
    });
    expect(denied).toEqual({ ok: false, error: "entryNotFound" });

    const insertedBatches: Record<string, unknown>[][] = [];
    const batchChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn(() =>
        Promise.resolve({
          data: [{ kind: "role", title: "Staff Engineer", organization: "Acme" }],
          error: null,
        }),
      ),
      insert: vi.fn((rows: Record<string, unknown>[]) => {
        insertedBatches.push(rows);
        return Promise.resolve({ error: null });
      }),
    };
    const supabaseSeed = { from: vi.fn(() => batchChain) } as unknown as SupabaseClient;

    const insertedCount = await seedEntriesBatch(supabaseSeed, USER_ID, [
      { kind: "role", title: "Staff Engineer", organization: "Acme", dateStart: "", dateEnd: "", baseDescription: "", tags: [], metrics: [] },
      { kind: "project", title: "Civy", organization: "", dateStart: "", dateEnd: "", baseDescription: "Builder", tags: [], metrics: [] },
    ]);
    expect(insertedCount).toBe(1);
    expect(insertedBatches[0]).toHaveLength(1);
  });

  it("compiles a tailored CV via MCP when ledger entries exist and quota allows", async () => {
    mockEnsureQuota.mockResolvedValue({ ok: true, data: true });
    mockResolvePersonal.mockResolvedValue({ fullName: "Carlos", details: [] });
    mockCompileLedger.mockResolvedValue({
      summary: "Distributed systems architect.",
      experience: [{ title: "Staff", organization: "Acme", dateStart: "2023", dateEnd: "Present", bullets: ["Cut p99 by 40%"] }],
      skills: ["Go", "SQL"],
    });

    const sampleEntry: CareerEntry = {
      id: ENTRY_ID,
      userId: USER_ID,
      kind: "role",
      title: "Staff",
      organization: "Acme",
      dateStart: "2023",
      dateEnd: "Present",
      baseDescription: "Led systems",
      tags: ["Go"],
      metrics: ["Cut p99 by 40%"],
      createdAt: "2026-10-01",
      updatedAt: "2026-10-01",
    };

    const entriesChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn(() => Promise.resolve({ data: [{ ...sampleEntry, user_id: USER_ID, date_start: "2023", date_end: "Present", base_description: "Led systems", created_at: "2026-10-01", updated_at: "2026-10-01" }], error: null })),
    };
    const memoriesChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn(() => Promise.resolve({ data: [], error: null })),
    };
    const resumesInsertChain = {
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: { id: "22222222-2222-4222-8222-222222222222" }, error: null })),
        })),
      })),
    };

    const profilesChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: { is_premium: true }, error: null })),
    };

    mockAdminRpc.mockResolvedValue({
      data: [{ allowed: true, credits_used: 3 }],
      error: null,
    });

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === "career_entries") return entriesChain;
      if (table === "career_memories") return memoriesChain;
      if (table === "profiles") return profilesChain;
      return resumesInsertChain;
    });

    const { compileCvForRoleForMcp } = await import("@/lib/mcp/ledger-service");
    const result = await compileCvForRoleForMcp(USER_ID, {
      targetRole: "Principal Systems Engineer",
      template: "carbon",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.resumeId).toBe("22222222-2222-4222-8222-222222222222");
      expect(result.data.template).toBe("carbon");
    }
  });
});
