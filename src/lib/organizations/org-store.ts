import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUuid } from "@/lib/resumes/defaults";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createOrgInputSchema,
  generateSeatCodesInputSchema,
  redeemSeatCodeInputSchema,
  updateOrgSettingsSchema,
  type OrgRole,
} from "./org-schema";
import {
  mapOrganizationRow,
  mapSeatCodeRow,
  parseRedeemRpcResult,
  resolveRole,
  type MintedSeatCode,
  type OrgRow,
  type OrgSeatCodeItem,
  type RedeemSeatCodeResult,
  type SeatCodeRow,
  type UserOrganization,
} from "./org-mappers";
import { generateSeatCodeRaw, hashSeatCode } from "./seat-code-crypto";

export type {
  MintedSeatCode,
  OrgSeatCodeItem,
  RedeemSeatCodeResult,
  UserOrganization,
};

async function getMemberRole(
  admin: SupabaseClient,
  userId: string,
  orgId: string,
): Promise<OrgRole | null> {
  if (!isUuid(orgId)) return null;
  const { data } = await admin
    .from("org_members")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();

  const rawRole = (data as { role?: string } | null)?.role;
  return rawRole ? resolveRole(rawRole) : null;
}

async function isOrgAdmin(admin: SupabaseClient, userId: string, orgId: string): Promise<boolean> {
  const role = await getMemberRole(admin, userId, orgId);
  return role === "owner" || role === "admin";
}

function countMembersByOrg(rows: { org_id: string }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.org_id, (counts.get(row.org_id) ?? 0) + 1);
  }
  return counts;
}

export async function loadUserOrganizations(userId: string): Promise<UserOrganization[]> {
  const admin = createAdminClient();
  const { data: memberships, error: memErr } = await admin
    .from("org_members")
    .select("org_id, role")
    .eq("user_id", userId);

  if (memErr || !Array.isArray(memberships) || memberships.length === 0) return [];
  const typedMemberships = memberships as { org_id: string; role: string }[];
  const orgIds = typedMemberships.map((m) => m.org_id);
  const roleByOrg = new Map(typedMemberships.map((m) => [m.org_id, resolveRole(m.role)]));

  const [orgsRes, countsRes] = await Promise.all([
    admin
      .from("organizations")
      .select("id, slug, name, mode, owner_id, seat_limit, allowed_domain, brand_kit, blind_defaults, created_at, updated_at")
      .in("id", orgIds)
      .order("created_at", { ascending: false }),
    admin.from("org_members").select("org_id").in("org_id", orgIds),
  ]);

  if (orgsRes.error || !Array.isArray(orgsRes.data)) return [];
  const countMap = countMembersByOrg(countsRes.data ?? []);

  return (orgsRes.data as OrgRow[]).map((org) =>
    mapOrganizationRow(org, roleByOrg.get(org.id) ?? "member", countMap.get(org.id) ?? 1),
  );
}

export async function loadOrgSeatCodes(
  userId: string,
  orgId: string,
): Promise<OrgSeatCodeItem[]> {
  const admin = createAdminClient();
  if (!(await isOrgAdmin(admin, userId, orgId))) return [];

  const { data, error } = await admin
    .from("org_seat_codes")
    .select("id, code_prefix, label, role, max_uses, uses_count, grants_pro_days, expires_at, revoked_at, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !Array.isArray(data)) return [];
  return (data as SeatCodeRow[]).map(mapSeatCodeRow);
}

export async function createOrganization(
  userId: string,
  rawInput: unknown,
): Promise<{ ok: true; org: UserOrganization } | { ok: false; error: string }> {
  const parsed = createOrgInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidInput" };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("organizations")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      mode: parsed.data.mode,
      owner_id: userId,
      allowed_domain: parsed.data.allowedDomain,
    })
    .select("id, slug, name, mode, owner_id, seat_limit, allowed_domain, brand_kit, blind_defaults, created_at, updated_at")
    .single();

  if (error) {
    return { ok: false, error: error.code === "23505" ? "slugTaken" : "createFailed" };
  }

  const org = data;
  const { error: memError } = await admin.from("org_members").insert({
    org_id: org.id,
    user_id: userId,
    role: "owner",
    joined_via: "owner",
  });

  if (memError) return { ok: false, error: "createFailed" };
  return { ok: true, org: mapOrganizationRow(org, "owner", 1) };
}

export async function updateOrganizationSettings(
  userId: string,
  orgId: string,
  rawInput: unknown,
): Promise<{ ok: true; org: UserOrganization } | { ok: false; error: string }> {
  const parsed = updateOrgSettingsSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidInput" };

  const admin = createAdminClient();
  const role = await getMemberRole(admin, userId, orgId);
  if (role !== "owner" && role !== "admin") {
    return { ok: false, error: "forbidden" };
  }

  const { data, error } = await admin
    .from("organizations")
    .update({
      name: parsed.data.name,
      allowed_domain: parsed.data.allowedDomain,
      brand_kit: parsed.data.brandKit,
      blind_defaults: parsed.data.blindDefaults,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orgId)
    .select("id, slug, name, mode, owner_id, seat_limit, allowed_domain, brand_kit, blind_defaults, created_at, updated_at")
    .maybeSingle();

  if (error || !data) return { ok: false, error: "saveFailed" };

  const counts = await admin.from("org_members").select("org_id").eq("org_id", orgId);
  const memberCount = Array.isArray(counts.data) ? counts.data.length : 1;
  return { ok: true, org: mapOrganizationRow(data, role, memberCount) };
}

export async function mintOrgSeatCodes(
  userId: string,
  orgId: string,
  rawInput: unknown,
): Promise<
  | { ok: true; minted: MintedSeatCode[]; items: OrgSeatCodeItem[] }
  | { ok: false; error: string }
> {
  const parsed = generateSeatCodesInputSchema.safeParse(rawInput);
  if (!parsed.success) return { ok: false, error: "invalidInput" };

  const admin = createAdminClient();
  if (!(await isOrgAdmin(admin, userId, orgId))) {
    return { ok: false, error: "forbidden" };
  }

  const expiresAt =
    parsed.data.expiresInDays !== undefined
      ? new Date(Date.now() + parsed.data.expiresInDays * 86_400_000).toISOString()
      : null;

  const minted: MintedSeatCode[] = [];
  const rows: Record<string, unknown>[] = [];

  for (let i = 0; i < parsed.data.count; i++) {
    const generated = generateSeatCodeRaw();
    minted.push({
      rawCode: generated.raw,
      prefix: generated.prefix,
      label: parsed.data.label,
      role: parsed.data.role,
      maxUses: parsed.data.maxUses,
      grantsProDays: parsed.data.grantsProDays,
      expiresAt,
    });
    rows.push({
      org_id: orgId,
      code_hash: generated.hash,
      code_prefix: generated.prefix,
      label: parsed.data.label,
      role: parsed.data.role,
      max_uses: parsed.data.maxUses,
      grants_pro_days: parsed.data.grantsProDays,
      expires_at: expiresAt,
      created_by: userId,
    });
  }

  const { data, error } = await admin
    .from("org_seat_codes")
    .insert(rows)
    .select("id, code_prefix, label, role, max_uses, uses_count, grants_pro_days, expires_at, revoked_at, created_at");

  if (error || !Array.isArray(data)) return { ok: false, error: "mintFailed" };
  return { ok: true, minted, items: (data as SeatCodeRow[]).map(mapSeatCodeRow) };
}

export async function revokeOrgSeatCode(
  userId: string,
  orgId: string,
  codeId: string,
): Promise<boolean> {
  if (!isUuid(orgId) || !isUuid(codeId)) return false;
  const admin = createAdminClient();
  if (!(await isOrgAdmin(admin, userId, orgId))) return false;

  const { error } = await admin
    .from("org_seat_codes")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", codeId)
    .eq("org_id", orgId)
    .is("revoked_at", null);

  return !error;
}

export async function redeemOrgSeatCode(
  userId: string,
  rawCode: unknown,
): Promise<{ ok: true; result: RedeemSeatCodeResult } | { ok: false; error: string }> {
  const parsed = redeemSeatCodeInputSchema.safeParse({ code: rawCode });
  if (!parsed.success) return { ok: false, error: "invalid_code" };

  const admin = createAdminClient();
  const rpcRes = await admin.rpc("redeem_org_seat_code", {
    p_code_hash: hashSeatCode(parsed.data.code),
    p_user_id: userId,
  });

  if (rpcRes.error) {
    console.error("Failed to redeem org seat code:", rpcRes.error.message);
    return { ok: false, error: "redeemFailed" };
  }

  return parseRedeemRpcResult(rpcRes.data);
}
