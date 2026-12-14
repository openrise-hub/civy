"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { CheckIcon } from "lucide-react";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { Button } from "@/components/ui/button";
import { useUser } from "@/contexts/UserContext";
import { isCommunityEdition } from "@/lib/edition";

const FEATURES = [
  "resumes",
  "templates",
  "history",
  "support",
] as const;

export function UpgradePrompt(): React.JSX.Element | null {
  const t = useTranslations("dashboard");
  const tP = useTranslations("premium");
  const tC = useTranslations("common");
  const { isPremium } = useUser();

  if (isCommunityEdition() || isPremium) return null;

  const perMonthRaw = tP("perMonth");
  const perMonth = perMonthRaw.startsWith("/") ? perMonthRaw : `/${perMonthRaw}`;

  return (
    <div className="rounded-xl border border-primary/25 bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2.5 min-w-0">
          <div>
            <h3 className="font-display text-base sm:text-lg font-semibold tracking-tight">{t("upgradeTitle")}</h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{t("upgradeDescription")}</p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {FEATURES.map((key) => (
              <div key={key} className="inline-flex items-center gap-1.5 text-xs text-foreground">
                <CheckIcon className="size-3.5 shrink-0 text-primary" />
                <span>{tP(`features.${key}`)}</span>
              </div>
            ))}
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckIcon className="size-3.5 shrink-0 text-primary" />
              <span>{tC("andMore")}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0 border-t border-border pt-3 sm:border-t-0 sm:pt-0">
          <p className="text-xs font-medium tabular-nums text-muted-foreground">
            {tP("from")} <span className="font-semibold text-foreground">{tP("monthlyPrice")}</span>
            {perMonth}
          </p>
          <UpgradeModal
            trigger={
              <Button variant="default" size="sm" className="civy-press">
                {t("upgradeButton")}
              </Button>
            }
          />
        </div>
      </div>
    </div>
  );
}
