import type * as React from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/actions";
import { loadOrgSeatCodes, loadUserOrganizations } from "@/lib/organizations/org-store";
import { OrganizationsWorkspace } from "./OrganizationsWorkspace";

export default async function OrganizationsPage(): Promise<React.JSX.Element> {
  const user = await getUser();
  if (!user) redirect("/login");

  const orgs = await loadUserOrganizations(user.id);
  const firstOrg = orgs[0];
  const canReadCodes = firstOrg && (firstOrg.role === "owner" || firstOrg.role === "admin");
  const initialCodes = canReadCodes ? await loadOrgSeatCodes(user.id, firstOrg.id) : [];

  return <OrganizationsWorkspace initialOrgs={orgs} initialCodes={initialCodes} />;
}
