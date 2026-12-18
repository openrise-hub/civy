import {
  normalizeBlindDefaults,
  normalizeBrandKit,
  ORG_MODES,
  ORG_ROLES,
  SEAT_CODE_ROLES,
  type BlindModeOptions,
  type OrgBrandKit,
  type OrgMode,
  type OrgRole,
  type SeatCodeRole,
} from "./org-schema";

export interface UserOrganization {
  id: string;
  slug: string;
  name: string;
  mode: OrgMode;
  ownerId: string;
  seatLimit: number;
  allowedDomain: string;
  brandKit: OrgBrandKit;
  blindDefaults: BlindModeOptions;
  role: OrgRole;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrgSeatCodeItem {
  id: string;
  codePrefix: string;
  label: string;
  role: SeatCodeRole;
  maxUses: number;
  usesCount: number;
  grantsProDays: number;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface MintedSeatCode {
  rawCode: string;
  prefix: string;
  label: string;
  role: SeatCodeRole;
  maxUses: number;
  grantsProDays: number;
  expiresAt: string | null;
}

export interface RedeemSeatCodeResult {
  orgId: string;
  orgName: string;
  orgSlug: string;
  role: SeatCodeRole;
  proDaysGranted: number;
}

export interface OrgRow {
  id: string;
  slug: string;
  name: string;
  mode: string;
  owner_id: string;
  seat_limit: number;
  allowed_domain: string | null;
  brand_kit: unknown;
  blind_defaults: unknown;
  created_at: string;
  updated_at: string;
}

export interface SeatCodeRow {
  id: string;
  code_prefix: string;
  label: string | null;
  role: string;
  max_uses: number;
  uses_count: number;
  grants_pro_days: number;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

interface RpcRedeemRow {
  ok?: boolean | null;
  error_code?: string | null;
  org_id?: string | null;
  org_name?: string | null;
  org_slug?: string | null;
  assigned_role?: string | null;
  pro_days_granted?: number | null;
}

export function resolveMode(raw: string): OrgMode {
  return (ORG_MODES as readonly string[]).includes(raw) ? (raw as OrgMode) : "agency";
}

export function resolveRole(raw: string): OrgRole {
  return (ORG_ROLES as readonly string[]).includes(raw) ? (raw as OrgRole) : "member";
}

export function resolveSeatRole(raw: string): SeatCodeRole {
  return (SEAT_CODE_ROLES as readonly string[]).includes(raw) ? (raw as SeatCodeRole) : "member";
}

export function mapOrganizationRow(row: OrgRow, role: OrgRole, memberCount: number): UserOrganization {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    mode: resolveMode(row.mode),
    ownerId: row.owner_id,
    seatLimit: row.seat_limit,
    allowedDomain: row.allowed_domain ?? "",
    brandKit: normalizeBrandKit(row.brand_kit),
    blindDefaults: normalizeBlindDefaults(row.blind_defaults),
    role,
    memberCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSeatCodeRow(row: SeatCodeRow): OrgSeatCodeItem {
  return {
    id: row.id,
    codePrefix: row.code_prefix,
    label: row.label ?? "",
    role: resolveSeatRole(row.role),
    maxUses: row.max_uses,
    usesCount: row.uses_count,
    grantsProDays: row.grants_pro_days,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  };
}

function extractRedeemRow(rawData: unknown): RpcRedeemRow | null {
  return (Array.isArray(rawData) ? rawData[0] : rawData) as RpcRedeemRow | null;
}

interface ValidRedeemRow {
  ok: true;
  org_id: string;
  org_name: string;
  org_slug: string;
  assigned_role?: string | null;
  pro_days_granted?: number | null;
}

function isValidRedeemRow(row: RpcRedeemRow | null): row is ValidRedeemRow {
  return Boolean(row?.ok === true && row.org_id && row.org_name && row.org_slug);
}

export function parseRedeemRpcResult(
  rawData: unknown,
): { ok: true; result: RedeemSeatCodeResult } | { ok: false; error: string } {
  const row = extractRedeemRow(rawData);
  if (!isValidRedeemRow(row)) {
    return { ok: false, error: row?.error_code ?? "invalid_code" };
  }

  return {
    ok: true,
    result: {
      orgId: row.org_id,
      orgName: row.org_name,
      orgSlug: row.org_slug,
      role: resolveSeatRole(row.assigned_role ?? "member"),
      proDaysGranted: typeof row.pro_days_granted === "number" ? row.pro_days_granted : 0,
    },
  };
}
