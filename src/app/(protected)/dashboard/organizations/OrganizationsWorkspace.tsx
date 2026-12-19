"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Building2, KeyRound, Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import {
  getOrgSeatCodesAction,
  getUserOrganizationsAction,
  redeemOrgSeatCodeAction,
  updateOrganizationSettingsAction,
} from "@/lib/organizations/org-actions";
import type { BlindModeOptions, OrgBrandKit } from "@/lib/organizations/org-schema";
import type { OrgSeatCodeItem, UserOrganization } from "@/lib/organizations/org-store";
import { cn } from "@/lib/utils";
import { CreateOrgDialog } from "./CreateOrgDialog";
import { OrgBlindModeCard } from "./OrgBlindModeCard";
import { OrgBrandKitCard } from "./OrgBrandKitCard";
import { OrgSeatCodesCard } from "./OrgSeatCodesCard";

type OrgTab = "brand" | "blind" | "codes";

function OrgRedeemBar({ onRedeemed }: { onRedeemed: () => Promise<void> }): React.JSX.Element {
  const t = useTranslations("organizations.redeem");
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();

  const handleRedeem = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!code.trim()) return;
    startTransition(async () => {
      const res = await redeemOrgSeatCodeAction(code);
      if (!res.ok) {
        toastManager.add({ type: "error", title: t(`errors.${res.error}`) || t("errors.invalid_code") });
        return;
      }
      setCode("");
      await onRedeemed();
      toastManager.add({ type: "success", title: t("successToast", { org: res.result.orgName }) });
    });
  };

  return (
    <form onSubmit={handleRedeem} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 text-xs font-medium text-foreground">
        <KeyRound className="size-4 text-primary shrink-0" />
        <span>{t("label")}</span>
      </div>
      <div className="flex flex-1 gap-2">
        <Input
          value={code}
          onChange={(e) => { setCode(e.target.value); }}
          placeholder="CIVY-XXXX-XXXX"
          maxLength={40}
          className="font-mono text-xs"
        />
        <Button type="submit" size="sm" variant="outline" disabled={pending || code.trim().length < 6}>
          {pending ? t("redeeming") : t("button")}
        </Button>
      </div>
    </form>
  );
}

function OrgSelectorStrip({
  orgs,
  selectedId,
  onSelect,
}: {
  orgs: UserOrganization[];
  selectedId: string | null;
  onSelect: (orgId: string) => void;
}): React.JSX.Element {
  const tModes = useTranslations("organizations.modes");
  const tRoles = useTranslations("organizations.roles");

  return (
    <div className="flex flex-wrap gap-2">
      {orgs.map((org) => {
        const active = org.id === selectedId;
        return (
          <button
            key={org.id}
            type="button"
            onClick={() => { onSelect(org.id); }}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
              active ? "border-primary bg-primary/5 text-foreground font-medium" : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            <Building2 className="size-3.5 text-primary shrink-0" />
            <span>{org.name}</span>
            <Badge variant="outline" size="sm">{tModes(org.mode)}</Badge>
            <Badge variant="secondary" size="sm">{tRoles(org.role)}</Badge>
            <span className="inline-flex items-center gap-1 text-[11px] tabular-nums opacity-75">
              <Users className="size-3" />
              {org.memberCount}/{org.seatLimit}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function useOrganizationsWorkspaceState(
  initialOrgs: UserOrganization[],
  initialCodes: OrgSeatCodeItem[],
) {
  const t = useTranslations("organizations");
  const [orgs, setOrgs] = useState<UserOrganization[]>(initialOrgs);
  const [selectedId, setSelectedId] = useState<string | null>(initialOrgs[0]?.id ?? null);
  const [codesByOrg, setCodesByOrg] = useState<Record<string, OrgSeatCodeItem[]>>(() =>
    initialOrgs[0] ? { [initialOrgs[0].id]: initialCodes } : {},
  );
  const [tab, setTab] = useState<OrgTab>("brand");
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, startSaveTransition] = useTransition();

  const activeOrg = orgs.find((o) => o.id === selectedId) ?? orgs[0] ?? null;
  const isAdmin = activeOrg?.role === "owner" || activeOrg?.role === "admin";
  const activeCodes = activeOrg ? (codesByOrg[activeOrg.id] ?? []) : [];

  const selectOrg = (orgId: string): void => {
    setSelectedId(orgId);
    if (!codesByOrg[orgId]) {
      void getOrgSeatCodesAction(orgId).then((res) => {
        if (res.ok) setCodesByOrg((prev) => ({ ...prev, [orgId]: res.codes }));
      });
    }
  };

  const refreshOrgs = async (): Promise<void> => {
    const res = await getUserOrganizationsAction();
    if (!res.ok) return;
    setOrgs(res.orgs);
    if (res.orgs[0] && !res.orgs.some((o) => o.id === selectedId)) {
      selectOrg(res.orgs[0].id);
    }
  };

  const patchActiveOrg = (patch: Partial<UserOrganization>): void => {
    if (!activeOrg) return;
    setOrgs((prev) => prev.map((o) => (o.id === activeOrg.id ? { ...o, ...patch } : o)));
  };

  const saveActiveOrg = (): void => {
    if (!activeOrg) return;
    startSaveTransition(async () => {
      const res = await updateOrganizationSettingsAction(activeOrg.id, {
        name: activeOrg.name,
        allowedDomain: activeOrg.allowedDomain,
        brandKit: activeOrg.brandKit,
        blindDefaults: activeOrg.blindDefaults,
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("saveError") });
        return;
      }
      setOrgs((prev) => prev.map((o) => (o.id === res.org.id ? res.org : o)));
      toastManager.add({ type: "success", title: t("savedToast") });
    });
  };

  return {
    orgs, activeOrg, isAdmin, activeCodes, codesByOrg, setCodesByOrg,
    tab, setTab, createOpen, setCreateOpen, saving, selectOrg, refreshOrgs,
    patchActiveOrg, saveActiveOrg, setOrgs, setSelectedId,
  };
}

function OrgEmptyState({ onOpenCreate }: { onOpenCreate: () => void }): React.JSX.Element {
  const t = useTranslations("organizations");
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
        <Building2 className="size-8 text-primary/70" />
        <div className="space-y-1 max-w-md">
          <p className="text-base font-semibold text-foreground">{t("emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("emptyDescription")}</p>
        </div>
        <Button type="button" size="sm" onClick={onOpenCreate}>
          <Plus className="size-4" />
          <span>{t("createButton")}</span>
        </Button>
      </CardContent>
    </Card>
  );
}

function ActiveOrgPanel({
  orgs,
  activeOrg,
  isAdmin,
  tab,
  saving,
  activeCodes,
  onSelectOrg,
  onTabChange,
  onPatchOrg,
  onSaveOrg,
  onSetCodesByOrg,
}: {
  orgs: UserOrganization[];
  activeOrg: UserOrganization;
  isAdmin: boolean;
  tab: OrgTab;
  saving: boolean;
  activeCodes: OrgSeatCodeItem[];
  onSelectOrg: (orgId: string) => void;
  onTabChange: (tab: OrgTab) => void;
  onPatchOrg: (patch: Partial<UserOrganization>) => void;
  onSaveOrg: () => void;
  onSetCodesByOrg: React.Dispatch<React.SetStateAction<Record<string, OrgSeatCodeItem[]>>>;
}): React.JSX.Element {
  const t = useTranslations("organizations");
  const visibleTabs: OrgTab[] = isAdmin ? ["brand", "blind", "codes"] : ["brand", "blind"];

  return (
    <div className="space-y-5">
      <OrgSelectorStrip orgs={orgs} selectedId={activeOrg.id} onSelect={onSelectOrg} />
      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {visibleTabs.map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={tab === key ? "default" : "ghost"}
            onClick={() => { onTabChange(key); }}
          >
            {t(`tabs.${key}`)}
          </Button>
        ))}
      </div>
      {tab === "brand" ? (
        <OrgBrandKitCard
          brandKit={activeOrg.brandKit}
          canEdit={isAdmin}
          saving={saving}
          onPatch={(patch: Partial<OrgBrandKit>) => {
            onPatchOrg({ brandKit: { ...activeOrg.brandKit, ...patch } });
          }}
          onSave={onSaveOrg}
        />
      ) : null}
      {tab === "blind" ? (
        <OrgBlindModeCard
          blindDefaults={activeOrg.blindDefaults}
          canEdit={isAdmin}
          saving={saving}
          onPatch={(patch: Partial<BlindModeOptions>) => {
            onPatchOrg({ blindDefaults: { ...activeOrg.blindDefaults, ...patch } });
          }}
          onSave={onSaveOrg}
        />
      ) : null}
      {tab === "codes" && isAdmin ? (
        <OrgSeatCodesCard
          orgId={activeOrg.id}
          codes={activeCodes}
          onCodesAdded={(items) => {
            onSetCodesByOrg((prev) => ({
              ...prev,
              [activeOrg.id]: [...items, ...(prev[activeOrg.id] ?? [])],
            }));
          }}
          onCodeRevoked={(codeId) => {
            const now = new Date().toISOString();
            onSetCodesByOrg((prev) => ({
              ...prev,
              [activeOrg.id]: (prev[activeOrg.id] ?? []).map((c) =>
                c.id === codeId ? { ...c, revokedAt: now } : c,
              ),
            }));
          }}
        />
      ) : null}
    </div>
  );
}

export function OrganizationsWorkspace({
  initialOrgs,
  initialCodes,
}: {
  initialOrgs: UserOrganization[];
  initialCodes: OrgSeatCodeItem[];
}): React.JSX.Element {
  const t = useTranslations("organizations");
  const st = useOrganizationsWorkspaceState(initialOrgs, initialCodes);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button type="button" size="sm" onClick={() => { st.setCreateOpen(true); }}>
          <Plus className="size-4" />
          <span>{t("createButton")}</span>
        </Button>
      </div>

      <OrgRedeemBar onRedeemed={st.refreshOrgs} />

      {st.orgs.length === 0 ? (
        <OrgEmptyState onOpenCreate={() => { st.setCreateOpen(true); }} />
      ) : null}

      {st.orgs.length > 0 && st.activeOrg ? (
        <ActiveOrgPanel
          orgs={st.orgs}
          activeOrg={st.activeOrg}
          isAdmin={st.isAdmin}
          tab={st.tab}
          saving={st.saving}
          activeCodes={st.activeCodes}
          onSelectOrg={st.selectOrg}
          onTabChange={st.setTab}
          onPatchOrg={st.patchActiveOrg}
          onSaveOrg={st.saveActiveOrg}
          onSetCodesByOrg={st.setCodesByOrg}
        />
      ) : null}

      <CreateOrgDialog
        open={st.createOpen}
        onOpenChange={st.setCreateOpen}
        onCreated={(org) => {
          st.setOrgs((prev) => [org, ...prev]);
          st.setSelectedId(org.id);
          st.setTab("brand");
        }}
      />
    </div>
  );
}
