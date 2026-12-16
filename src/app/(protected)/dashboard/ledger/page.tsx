import type React from "react";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { loadCareerLedger } from "@/lib/ledger/ledger-store";
import { LedgerWorkspace } from "./LedgerWorkspace";

export default async function CareerLedgerPage(): Promise<React.JSX.Element> {
  const auth = await getAuthContext();
  if (!auth.ok) redirect("/login");
  const ledger = await loadCareerLedger(auth.supabase, auth.user.id);
  return <LedgerWorkspace initialLedger={ledger} />;
}
