import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const USER_ID = "user-123";
const RESUME_ID = "11111111-1111-4111-8111-111111111111";
const FOLDER_ID = "22222222-2222-4222-8222-222222222222";
const RAW_RLS_ERROR = 'new row violates row-level security policy for table "resumes"';

const mockUserFrom = vi.fn();
const mockAdminFrom = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: vi.fn(() =>
    Promise.resolve({
      ok: true,
      user: { id: USER_ID },
      supabase: { from: mockUserFrom },
    }),
  ),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(() => ({
    from: mockAdminFrom,
  })),
}));

vi.mock("@/lib/analytics/actions", () => ({
  trackEvent: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/resumes/queries", () => ({
  checkResumeQuota: vi.fn(() => Promise.resolve({ allowed: true, isPremium: false })),
  cloneJsonData: vi.fn((d: unknown) => d),
  generateSecureShareSlug: vi.fn(() => "test-slug"),
}));

interface UpdateChain {
  calls: { method: string; args: unknown[] }[];
  update: (payload: unknown) => UpdateChain;
  eq: (col: string, val: unknown) => UpdateChain;
  is: (col: string, val: unknown) => UpdateChain;
  not: (col: string, op: string, val: unknown) => UpdateChain;
  in: (col: string, val: unknown) => UpdateChain;
  select: (cols: string) => Promise<{ data: unknown; error: unknown }>;
  then: (onfulfilled?: (value: { error: unknown }) => unknown) => Promise<unknown>;
}

function createChain(result: { data: unknown; error: unknown }): UpdateChain {
  const calls: { method: string; args: unknown[] }[] = [];
  const chain: UpdateChain = {
    calls,
    update: (payload) => { calls.push({ method: "update", args: [payload] }); return chain; },
    eq: (col, val) => { calls.push({ method: "eq", args: [col, val] }); return chain; },
    is: (col, val) => { calls.push({ method: "is", args: [col, val] }); return chain; },
    not: (col, op, val) => { calls.push({ method: "not", args: [col, op, val] }); return chain; },
    in: (col, val) => { calls.push({ method: "in", args: [col, val] }); return chain; },
    select: (cols) => { calls.push({ method: "select", args: [cols] }); return Promise.resolve(result); },
    then: (onfulfilled) => Promise.resolve({ error: result.error }).then(onfulfilled),
  };
  return chain;
}

describe("Resume deletion & RLS error sanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("bulkDeleteResumes uses admin client scoped strictly to user_id and returns deleted count", async () => {
    const adminChain = createChain({ data: [{ id: RESUME_ID }], error: null });
    mockAdminFrom.mockReturnValue(adminChain);
    mockUserFrom.mockImplementation(() => {
      throw new Error("Should not use user-scoped client for bulkDeleteResumes update");
    });

    const { bulkDeleteResumes } = await import("../management-actions");
    const result = await bulkDeleteResumes([RESUME_ID]);

    expect(result).toEqual({ count: 1 });
    expect(mockAdminFrom).toHaveBeenCalledWith("resumes");
    expect(adminChain.calls).toContainEqual({ method: "eq", args: ["user_id", USER_ID] });
    expect(adminChain.calls).toContainEqual({ method: "is", args: ["deleted_at", null] });
    expect(adminChain.calls).toContainEqual({ method: "in", args: ["id", [RESUME_ID]] });
  });

  it("sanitizes raw Supabase RLS errors across resume actions", async () => {
    const failingAdmin = createChain({ data: null, error: { message: RAW_RLS_ERROR } });
    mockAdminFrom.mockReturnValue(failingAdmin);

    const userSelectChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: { id: FOLDER_ID }, error: null })),
      update: vi.fn(() => createChain({ data: null, error: { message: RAW_RLS_ERROR } })),
    };
    mockUserFrom.mockReturnValue(userSelectChain);

    const { bulkDeleteResumes, restoreResume, assignResumeToFolder } = await import("../management-actions");
    const { deleteResume } = await import("../actions");

    const results = await Promise.all([
      bulkDeleteResumes([RESUME_ID]),
      restoreResume(RESUME_ID),
      assignResumeToFolder(RESUME_ID, FOLDER_ID),
      deleteResume(RESUME_ID),
    ]);

    for (const res of results) {
      expect(res.error).toBeTruthy();
      expect(res.error?.toLowerCase()).not.toContain("row-level security");
      expect(res.error?.toLowerCase()).not.toContain('table "resumes"');
      expect(res.error?.toLowerCase()).not.toContain("new row violates");
    }
  });
});
