"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Copy, Download, KeyRound, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toastManager } from "@/components/ui/toast";
import { mintOrgSeatCodesAction, revokeOrgSeatCodeAction } from "@/lib/organizations/org-actions";
import { SEAT_CODE_ROLES, type SeatCodeRole } from "@/lib/organizations/org-schema";
import type { MintedSeatCode, OrgSeatCodeItem } from "@/lib/organizations/org-store";

function downloadMintedCsv(minted: MintedSeatCode[]): void {
  const header = "code,role,max_uses,pro_days,label,expires_at";
  const rows = minted.map((m) =>
    [m.rawCode, m.role, m.maxUses, m.grantsProDays, JSON.stringify(m.label), m.expiresAt ?? ""].join(","),
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "civy-seat-codes.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function MintedCodesBanner({ minted }: { minted: MintedSeatCode[] }): React.JSX.Element {
  const t = useTranslations("organizations.seatCodes");
  const allText = minted.map((m) => m.rawCode).join("\n");

  return (
    <div className="rounded-lg border border-primary/35 bg-primary/5 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">{t("newlyMintedTitle")}</p>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(allText).then(() => {
                toastManager.add({ type: "success", title: t("copiedToast") });
              });
            }}
          >
            <Copy className="size-3" />
            <span>{t("copyAll")}</span>
          </Button>
          <Button type="button" size="xs" variant="outline" onClick={() => { downloadMintedCsv(minted); }}>
            <Download className="size-3" />
            <span>CSV</span>
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 max-h-40 overflow-y-auto">
        {minted.map((item) => (
          <code
            key={item.rawCode}
            className="rounded border border-border bg-card px-2 py-1 font-mono text-xs text-foreground"
          >
            {item.rawCode}
          </code>
        ))}
      </div>
    </div>
  );
}

function MintCodesForm({
  orgId,
  onMinted,
}: {
  orgId: string;
  onMinted: (minted: MintedSeatCode[], items: OrgSeatCodeItem[]) => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.seatCodes");
  const tRoles = useTranslations("organizations.roles");
  const [count, setCount] = useState("5");
  const [maxUses, setMaxUses] = useState("1");
  const [grantsProDays, setGrantsProDays] = useState("90");
  const [role, setRole] = useState<SeatCodeRole>("member");
  const [label, setLabel] = useState("");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const res = await mintOrgSeatCodesAction(orgId, {
        count: Number.parseInt(count, 10) || 1,
        maxUses: Number.parseInt(maxUses, 10) || 1,
        grantsProDays: Number.parseInt(grantsProDays, 10) || 0,
        role,
        label: label.trim(),
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("mintError") });
        return;
      }
      onMinted(res.minted, res.items);
      setLabel("");
      toastManager.add({ type: "success", title: t("mintedToast", { count: res.minted.length }) });
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field>
          <FieldLabel>{t("countLabel")}</FieldLabel>
          <Input type="number" min={1} max={50} value={count} onChange={(e) => { setCount(e.target.value); }} />
        </Field>
        <Field>
          <FieldLabel>{t("maxUsesLabel")}</FieldLabel>
          <Input type="number" min={1} max={500} value={maxUses} onChange={(e) => { setMaxUses(e.target.value); }} />
        </Field>
        <Field>
          <FieldLabel>{t("proDaysLabel")}</FieldLabel>
          <Input type="number" min={0} max={730} value={grantsProDays} onChange={(e) => { setGrantsProDays(e.target.value); }} />
        </Field>
        <Field>
          <FieldLabel>{t("roleLabel")}</FieldLabel>
          <Select value={role} onValueChange={(v: SeatCodeRole | null) => { if (v) setRole(v); }} modal={false}>
            <SelectTrigger aria-label={t("roleLabel")}>
              <SelectValue>{tRoles(role)}</SelectValue>
            </SelectTrigger>
            <SelectPopup>
              {SEAT_CODE_ROLES.map((r) => (
                <SelectItem key={r} value={r}>{tRoles(r)}</SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </Field>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field>
            <FieldLabel>{t("batchLabel")}</FieldLabel>
            <Input value={label} onChange={(e) => { setLabel(e.target.value); }} placeholder={t("batchPlaceholder")} maxLength={80} />
          </Field>
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          <Plus className="size-3.5" />
          <span>{pending ? t("minting") : t("mintButton")}</span>
        </Button>
      </div>
    </form>
  );
}

export function OrgSeatCodesCard({
  orgId,
  codes,
  onCodesAdded,
  onCodeRevoked,
}: {
  orgId: string;
  codes: OrgSeatCodeItem[];
  onCodesAdded: (items: OrgSeatCodeItem[]) => void;
  onCodeRevoked: (codeId: string) => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.seatCodes");
  const tRoles = useTranslations("organizations.roles");
  const [recentMinted, setRecentMinted] = useState<MintedSeatCode[]>([]);

  const handleRevoke = (codeId: string): void => {
    void revokeOrgSeatCodeAction(orgId, codeId).then((res) => {
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("revokeError") });
        return;
      }
      onCodeRevoked(codeId);
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <MintCodesForm
          orgId={orgId}
          onMinted={(minted, items) => {
            setRecentMinted(minted);
            onCodesAdded(items);
          }}
        />
        {recentMinted.length > 0 ? <MintedCodesBanner minted={recentMinted} /> : null}

        {codes.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {codes.map((code) => (
              <div key={code.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <code className="font-mono text-xs font-semibold text-foreground">{code.codePrefix}-****</code>
                    <Badge variant="outline" size="sm">{tRoles(code.role)}</Badge>
                    <Badge variant={code.revokedAt ? "destructive" : "secondary"} size="sm">
                      {code.revokedAt ? t("revokedBadge") : `${String(code.usesCount)} / ${String(code.maxUses)}`}
                    </Badge>
                    {code.grantsProDays > 0 ? (
                      <Badge variant="success" size="sm">{t("proDaysBadge", { days: code.grantsProDays })}</Badge>
                    ) : null}
                  </div>
                  {code.label ? <p className="text-[11px] text-muted-foreground">{code.label}</p> : null}
                </div>
                {!code.revokedAt ? (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => { handleRevoke(code.id); }}
                    aria-label={t("revokeAria")}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
