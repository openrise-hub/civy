"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useUser } from "@/contexts/UserContext";
import { AppShell } from "@/components/app/AppShell";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { PremiumUpgradeForm } from "@/components/upgrade/PremiumUpgradeForm";
import { RedeemSeatCodeCard } from "@/components/upgrade/RedeemSeatCodeCard";

export default function UpgradePage(): React.JSX.Element {
  const { isPremium, profile } = useUser();
  const t = useTranslations("premium");
  const router = useRouter();

  const isChangingPlan = Boolean(isPremium && profile?.premium_tier);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="pb-5 border-b border-border">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {isChangingPlan ? t("changePlan") : t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        <Card className="max-w-3xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">
              {isChangingPlan ? t("changePlan") : t("title")}
            </CardTitle>
            <CardDescription>{t("subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            <PremiumUpgradeForm
              isPremium={isPremium}
              currentTier={profile?.premium_tier ?? null}
              onSuccess={() => { router.push("/dashboard/settings"); }}
            />
          </CardContent>
        </Card>

        <RedeemSeatCodeCard />
      </div>
    </AppShell>
  );
}
