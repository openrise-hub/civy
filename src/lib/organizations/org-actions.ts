"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import {
  createOrganization,
  loadOrgSeatCodes,
  loadUserOrganizations,
  mintOrgSeatCodes,
  redeemOrgSeatCode,
  revokeOrgSeatCode,
  updateOrganizationSettings,
  type MintedSeatCode,
  type OrgSeatCodeItem,
  type RedeemSeatCodeResult,
  type UserOrganization,
} from "./org-store";

export async function getUserOrganizationsAction(): Promise<
  { ok: true; orgs: UserOrganization[] } | { ok: false; error: "auth" }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const orgs = await loadUserOrganizations(auth.user.id);
  return { ok: true, orgs };
}

export async function getOrgSeatCodesAction(
  orgId: string,
): Promise<{ ok: true; codes: OrgSeatCodeItem[] } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const codes = await loadOrgSeatCodes(auth.user.id, orgId);
  return { ok: true, codes };
}

export async function createOrganizationAction(
  rawInput: unknown,
): Promise<{ ok: true; org: UserOrganization } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await createOrganization(auth.user.id, rawInput);
  if (res.ok) revalidatePath("/dashboard/organizations");
  return res;
}

export async function updateOrganizationSettingsAction(
  orgId: string,
  rawInput: unknown,
): Promise<{ ok: true; org: UserOrganization } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await updateOrganizationSettings(auth.user.id, orgId, rawInput);
  if (res.ok) revalidatePath("/dashboard/organizations");
  return res;
}

export async function mintOrgSeatCodesAction(
  orgId: string,
  rawInput: unknown,
): Promise<
  | { ok: true; minted: MintedSeatCode[]; items: OrgSeatCodeItem[] }
  | { ok: false; error: string }
> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await mintOrgSeatCodes(auth.user.id, orgId, rawInput);
  if (res.ok) revalidatePath("/dashboard/organizations");
  return res;
}

export async function revokeOrgSeatCodeAction(
  orgId: string,
  codeId: string,
): Promise<{ ok: boolean }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false };
  const ok = await revokeOrgSeatCode(auth.user.id, orgId, codeId);
  if (ok) revalidatePath("/dashboard/organizations");
  return { ok };
}

export async function redeemOrgSeatCodeAction(
  rawCode: unknown,
): Promise<{ ok: true; result: RedeemSeatCodeResult } | { ok: false; error: string }> {
  const auth = await getAuthContext();
  if (!auth.ok) return { ok: false, error: "auth" };
  const res = await redeemOrgSeatCode(auth.user.id, rawCode);
  if (res.ok) {
    revalidatePath("/", "layout");
    revalidatePath("/dashboard/organizations");
    revalidatePath("/dashboard");
    revalidatePath("/upgrade");
  }
  return res;
}
