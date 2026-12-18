import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEmptyResume } from "@/lib/resumes/defaults";
import {
  anonymizeResumeForBlindMode,
  applyOrgBrandKitToResume,
  applyOrgPresentation,
} from "../brand-and-blind";
import {
  DEFAULT_BLIND_MODE,
  DEFAULT_BRAND_KIT,
  normalizeOrgSlug,
  orgBrandKitSchema,
} from "../org-schema";
import { generateSeatCodeRaw, hashSeatCode } from "../seat-code-crypto";

vi.mock("server-only", () => ({}));

const mockAdminFrom = vi.fn();
const mockAdminRpc = vi.fn<(...args: unknown[]) => Promise<{ data: unknown; error: unknown }>>();

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
  }),
}));

import {
  mintOrgSeatCodes,
  redeemOrgSeatCode,
  updateOrganizationSettings,
} from "../org-store";

describe("B2B organizations, white-label brand kit, and blind mode", () => {
  beforeEach(() => {
    mockAdminFrom.mockReset();
    mockAdminRpc.mockReset();
  });

  it("anonymizes names, contacts, handles, avatars, and employers while keeping metrics", () => {
    const base = createEmptyResume();
    const candidate = {
      ...base,
      personal: {
        fullName: "Carlos Bolívar",
        jobTitle: "Staff Engineer @carlosdev",
        avatar: "https://cdn.example.com/photo.jpg",
        details: [
          { id: "d1", visible: true, type: "email" as const, value: "carlos@private.dev" },
          { id: "d2", visible: true, type: "phone" as const, value: "+1 415-555-0199" },
          { id: "d3", visible: true, type: "location" as const, value: "Caracas" },
          {
            id: "d4",
            visible: true,
            type: "link" as const,
            value: { label: "LinkedIn", url: "https://linkedin.com/in/carlosb" },
          },
          {
            id: "d5",
            visible: true,
            type: "link" as const,
            value: { label: "Case Study", url: "https://docs.example.com/arch" },
          },
        ],
      },
      sections: [
        {
          id: "sec-exp",
          title: "Work Experience",
          visible: true,
          content: {
            id: "c-exp",
            layout: "list" as const,
            items: [
              { id: "h1", visible: true, type: "heading" as const, value: "Staff Engineer" },
              { id: "s1", visible: true, type: "sub-heading" as const, value: "Acme Payments" },
              {
                id: "b1",
                visible: true,
                type: "description" as const,
                value:
                  "Led payments at Acme Payments (2021 - 2026) handling $4.5M ARR at 95ms p95. Ping carlos@private.dev.",
              },
            ],
          },
        },
      ],
    };

    const blind = anonymizeResumeForBlindMode(candidate, {
      ...DEFAULT_BLIND_MODE,
      enabled: true,
      maskLastName: true,
      maskContactInfo: true,
      maskSocialHandles: true,
      maskEmployers: true,
      employerPlaceholder: "Series B FinTech",
      stripPhoto: true,
    });

    expect(blind.personal.fullName).toBe("Carlos B.");
    expect(blind.personal.avatar).toBeUndefined();
    const serialized = JSON.stringify(blind);
    expect(serialized).not.toContain("carlos@private.dev");
    expect(serialized).not.toContain("415-555-0199");
    expect(serialized).not.toContain("linkedin.com/in/carlosb");
    expect(serialized).not.toContain("@carlosdev");
    expect(serialized).not.toContain("Acme Payments");
    expect(serialized).toContain("Series B FinTech #1");
    expect(serialized).toContain("2021 - 2026");
    expect(serialized).toContain("$4.5M ARR");
    expect(serialized).toContain("https://docs.example.com/arch");
  });

  it("applies white-label brand kit overrides and validates strict https logo + hex color", () => {
    expect(
      orgBrandKitSchema.safeParse({ logoUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(
      orgBrandKitSchema.safeParse({ accentColor: "red" }).success,
    ).toBe(false);

    const base = createEmptyResume();
    const applied = applyOrgBrandKitToResume(base, {
      ...DEFAULT_BRAND_KIT,
      displayName: "Apex Recruiting",
      accentColor: "#0F766E",
      defaultTemplate: "swiss",
      headerNote: "Presented by Apex Recruiting (Confidential)",
      footerText: "Apex Talent Shortlist | Page {{PAGE_NUMBER}}",
      hideCivyBranding: true,
    });

    expect(applied.hideCivyFooter).toBe(true);
    expect(applied.resume.metadata.template).toBe("swiss");
    expect(applied.resume.metadata.showTopNote).toBe(true);
    expect(applied.resume.metadata.showFooter).toBe(true);
    expect(applied.templateConfig.colors?.sectionTitles).toBe("#0F766E");
    expect(applied.templateConfig.templates?.topNote).toContain("Apex Recruiting");

    const combined = applyOrgPresentation(
      base,
      { ...DEFAULT_BRAND_KIT, accentColor: "#1D4ED8" },
      { ...DEFAULT_BLIND_MODE, enabled: true, candidateAlias: "Candidate #402" },
    );
    expect(combined.resume.personal.fullName).toBe("Candidate #402");
    expect(combined.templateConfig.colors?.links).toBe("#1D4ED8");
  });

  it("normalizes org slugs, hashes seat codes consistently, and enforces admin RBAC + RPC redemption", async () => {
    expect(normalizeOrgSlug("  Apex Talent & Partners!! ")).toBe("apex-talent-partners");
    const generated = generateSeatCodeRaw();
    expect(generated.raw).toMatch(/^CIVY-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(hashSeatCode(` ${generated.raw.toLowerCase()} `)).toBe(generated.hash);

    mockAdminFrom.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { role: "member" } }),
    });

    const deniedUpdate = await updateOrganizationSettings(
      "user-member",
      "11111111-1111-4111-8111-111111111111",
      {
        name: "Org",
        allowedDomain: "",
        brandKit: DEFAULT_BRAND_KIT,
        blindDefaults: DEFAULT_BLIND_MODE,
      },
    );
    expect(deniedUpdate).toEqual({ ok: false, error: "forbidden" });

    const deniedMint = await mintOrgSeatCodes(
      "user-member",
      "11111111-1111-4111-8111-111111111111",
      { count: 2, maxUses: 1, role: "member", grantsProDays: 30 },
    );
    expect(deniedMint).toEqual({ ok: false, error: "forbidden" });

    mockAdminRpc.mockResolvedValueOnce({
      data: [{ ok: false, error_code: "already_redeemed" }],
      error: null,
    });
    const dup = await redeemOrgSeatCode("user-1", generated.raw);
    expect(dup).toEqual({ ok: false, error: "already_redeemed" });

    mockAdminRpc.mockResolvedValueOnce({
      data: [
        {
          ok: true,
          org_id: "22222222-2222-4222-8222-222222222222",
          org_name: "UCAB Career Center",
          org_slug: "ucab-career",
          assigned_role: "member",
          pro_days_granted: 180,
        },
      ],
      error: null,
    });
    const ok = await redeemOrgSeatCode("user-2", generated.raw);
    expect(ok).toEqual({
      ok: true,
      result: {
        orgId: "22222222-2222-4222-8222-222222222222",
        orgName: "UCAB Career Center",
        orgSlug: "ucab-career",
        role: "member",
        proDaysGranted: 180,
      },
    });
  });
});
