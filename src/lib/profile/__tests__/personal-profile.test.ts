import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PersonalInfo } from "@/types/resume";
import {
  instantiatePersonalProfile,
  isPersonalProfileEmpty,
  normalizePersonalProfile,
  parsePersonalProfile,
  personalProfilesMatch,
} from "../personal-profile";
import { persistPersonalProfile, resolvePersonalDefaults } from "../personal-profile-store";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const USER_ID = "user-abc-123";
const CREATED_RESUME_ID = "33333333-3333-4333-8333-333333333333";

const mockUserFrom = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getAuthContext: vi.fn(() =>
    Promise.resolve({
      ok: true,
      user: { id: USER_ID },
      supabase: { from: mockUserFrom },
    }),
  ),
}));

vi.mock("@/lib/analytics/actions", () => ({
  trackEvent: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/resumes/queries", () => ({
  checkResumeQuota: vi.fn(() => Promise.resolve({ allowed: true, isPremium: false })),
  cloneJsonData: vi.fn((d: unknown) => d),
  applyTemplateToLatestResume: vi.fn(() => Promise.resolve(null)),
  formatResumeValidationError: vi.fn(() => "Invalid"),
  mapFolderJoin: vi.fn(() => null),
}));

const SAMPLE_PERSONAL: PersonalInfo = {
  fullName: "  Jane Doe  ",
  jobTitle: "  Staff Software Engineer  ",
  details: [
    { id: "orig-email", type: "email", value: "jane@example.com", visible: true },
    { id: "orig-phone", type: "phone", value: "  ", visible: true },
    {
      id: "orig-link",
      type: "link",
      value: { label: "GitHub", url: "https://github.com/janedoe" },
      visible: true,
    },
  ],
};

describe("personal-profile pure helpers", () => {
  it("validates profile payloads and rejects unsafe link protocols", () => {
    const valid = parsePersonalProfile({
      fullName: "Jane Doe",
      jobTitle: "Engineer",
      details: [
        { id: "1", type: "link", value: { label: "Site", url: "https://example.com" }, visible: true },
      ],
    });
    expect(valid?.fullName).toBe("Jane Doe");

    const unsafe = parsePersonalProfile({
      fullName: "Jane Doe",
      details: [
        { id: "1", type: "link", value: { label: "Bad", url: "javascript:alert(1)" }, visible: true },
      ],
    });
    expect(unsafe).toBeNull();
    expect(parsePersonalProfile("not-an-object")).toBeNull();
  });

  it("normalizes empty details, instantiates fresh IDs, and matches structurally", () => {
    const normalized = normalizePersonalProfile(SAMPLE_PERSONAL);
    expect(normalized.fullName).toBe("Jane Doe");
    expect(normalized.jobTitle).toBe("Staff Software Engineer");
    expect(normalized.details).toHaveLength(2);
    expect(isPersonalProfileEmpty(normalized)).toBe(false);
    expect(isPersonalProfileEmpty({ fullName: " ", details: [] })).toBe(true);

    const first = instantiatePersonalProfile(normalized);
    const second = instantiatePersonalProfile(normalized);
    expect(first.details[0]?.id).toBeTruthy();
    expect(first.details[0]?.id).not.toBe("orig-email");
    expect(first.details[0]?.id).not.toBe(second.details[0]?.id);

    expect(personalProfilesMatch(first, normalized)).toBe(true);
    expect(personalProfilesMatch({ ...first, fullName: "Other Name" }, normalized)).toBe(false);
  });
});

describe("personal-profile-store", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prefers saved profiles.personal_profile over resume fallback", async () => {
    const savedProfile: PersonalInfo = {
      fullName: "Saved Name",
      jobTitle: "Designer",
      details: [{ id: "saved-1", type: "email", value: "saved@example.com", visible: true }],
    };

    const profileChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: { personal_profile: savedProfile }, error: null })),
    };

    const supabase = {
      from: vi.fn(() => profileChain),
    } as unknown as SupabaseClient;

    const resolved = await resolvePersonalDefaults(supabase, USER_ID);
    expect(supabase.from).toHaveBeenCalledTimes(1);
    expect(supabase.from).toHaveBeenCalledWith("profiles");
    expect(resolved?.fullName).toBe("Saved Name");
    expect(resolved?.details[0]?.id).not.toBe("saved-1");
  });

  it("falls back to latest active resume personal info and returns null when none exists", async () => {
    const fallbackPersonal: PersonalInfo = {
      fullName: "Resume Owner",
      details: [{ id: "old-1", type: "phone", value: "+15550001", visible: true }],
    };

    const emptyProfileChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: { personal_profile: null }, error: null })),
    };

    const resumeFallbackChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn<() => Promise<{ data: { data: { personal: PersonalInfo } } | null; error: null }>>(
        () => Promise.resolve({ data: { data: { personal: fallbackPersonal } }, error: null }),
      ),
    };

    const supabase = {
      from: vi.fn((table: string) => (table === "profiles" ? emptyProfileChain : resumeFallbackChain)),
    } as unknown as SupabaseClient;

    const resolved = await resolvePersonalDefaults(supabase, USER_ID);
    expect(resolved?.fullName).toBe("Resume Owner");
    expect(resolved?.details[0]?.id).not.toBe("old-1");

    resumeFallbackChain.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    const emptyResolved = await resolvePersonalDefaults(supabase, USER_ID);
    expect(emptyResolved).toBeNull();
  });

  it("persists updates, inserts missing profile rows, and rejects empty payloads", async () => {
    const rejectResult = await persistPersonalProfile(
      { from: vi.fn() } as unknown as SupabaseClient,
      USER_ID,
      { fullName: "   ", details: [] },
    );
    expect(rejectResult).toEqual({ ok: false });

    const updateSelect = vi.fn(() => Promise.resolve({ data: [{ id: USER_ID }], error: null }));
    const updateEq = vi.fn(() => ({ select: updateSelect }));
    const updateFn = vi.fn(() => ({ eq: updateEq }));
    const insertFn = vi.fn(() => Promise.resolve({ error: null }));

    const supabase = {
      from: vi.fn(() => ({ update: updateFn, insert: insertFn })),
    } as unknown as SupabaseClient;

    const updated = await persistPersonalProfile(supabase, USER_ID, SAMPLE_PERSONAL);
    expect(updated.ok).toBe(true);
    expect(insertFn).not.toHaveBeenCalled();

    updateSelect.mockResolvedValueOnce({ data: [], error: null });
    const inserted = await persistPersonalProfile(supabase, USER_ID, SAMPLE_PERSONAL);
    expect(inserted.ok).toBe(true);
    expect(insertFn).toHaveBeenCalledTimes(1);
  });

  it("prefills newly created resumes in createResumeSafe from saved personal profile", async () => {
    const savedProfile: PersonalInfo = {
      fullName: "Carlos Bolivar",
      jobTitle: "Product Architect",
      details: [{ id: "src-mail", type: "email", value: "carlos@civy.live", visible: true }],
    };

    const insertedPayloads: Record<string, unknown>[] = [];

    const profilesChain = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(() => Promise.resolve({ data: { personal_profile: savedProfile }, error: null })),
    };

    const resumesChain = {
      insert: vi.fn((payload: Record<string, unknown>) => {
        insertedPayloads.push(payload);
        return {
          select: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: { id: CREATED_RESUME_ID }, error: null })),
          })),
        };
      }),
    };

    mockUserFrom.mockImplementation((table: string) =>
      table === "profiles" ? profilesChain : resumesChain,
    );

    const { createResumeSafe } = await import("@/lib/resumes/actions");
    const outcome = await createResumeSafe();

    expect(outcome).toEqual({ ok: true, id: CREATED_RESUME_ID });
    expect(insertedPayloads).toHaveLength(1);
    const dataBlob = insertedPayloads[0]?.data as { personal?: PersonalInfo } | undefined;
    expect(dataBlob?.personal?.fullName).toBe("Carlos Bolivar");
    expect(dataBlob?.personal?.jobTitle).toBe("Product Architect");
    expect(dataBlob?.personal?.details[0]?.id).not.toBe("src-mail");
  });
});
