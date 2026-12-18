"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import type { AiQuotaSnapshot } from "@/lib/ai/quota";

function formatResetDate(iso: string, locale: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "-";
  return new Date(parsed).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function resolveBarTone(ratio: number): string {
  if (ratio >= 90) return "bg-destructive";
  if (ratio >= 70) return "bg-amber-500";
  return "bg-primary";
}

function QuotaProgressBar({ snapshot }: { snapshot: AiQuotaSnapshot }): React.JSX.Element {
  const ratio = snapshot.limit > 0 ? Math.min(100, Math.round((snapshot.used / snapshot.limit) * 100)) : 0;
  const barTone = resolveBarTone(ratio);

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className={`h-full transition-all duration-300 ${barTone}`} style={{ width: `${String(ratio)}%` }} />
    </div>
  );
}

export function AiQuotaCard(): React.JSX.Element {
  const t = useTranslations("settings.aiQuota");
  const locale = useLocale();
  const [snapshot, setSnapshot] = useState<AiQuotaSnapshot | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/ai/quota", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<AiQuotaSnapshot>) : null))
      .then((data) => {
        if (active && data) setSnapshot(data);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <CardTitle>{t("title")}</CardTitle>
            </div>
            {snapshot ? (
              <Badge variant={snapshot.isPremium ? "success" : "secondary"} size="sm">
                {snapshot.unlimited ? t("unlimited") : `${String(snapshot.used)} / ${String(snapshot.limit)}`}
              </Badge>
            ) : null}
          </div>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {snapshot ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {snapshot.unlimited
                    ? t("unlimited")
                    : t("usageLabel", { used: snapshot.used, limit: snapshot.limit })}
                </span>
                <span>{t("resetsOn", { date: formatResetDate(snapshot.resetsAt, locale) })}</span>
              </div>
              {!snapshot.unlimited ? <QuotaProgressBar snapshot={snapshot} /> : null}
            </div>
          ) : null}

          <div className="space-y-1.5 rounded-lg border border-border bg-muted/25 p-3 text-xs">
            <p className="font-medium text-foreground">{t("costsTitle")}</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>{t("costStandard")}</li>
              <li>{t("costSection")}</li>
              <li>{t("costHeavy")}</li>
            </ul>
          </div>
        </CardContent>

        {snapshot && !snapshot.unlimited && !snapshot.isPremium ? (
          <CardFooter className="border-t border-border pt-4">
            <Button type="button" size="sm" onClick={() => { setUpgradeOpen(true); }}>
              {t("upgradeAction")}
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </>
  );
}
