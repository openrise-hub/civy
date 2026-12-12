"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PremiumUpgradeForm, type PricingTier } from "@/components/upgrade/PremiumUpgradeForm";

interface UpgradeModalProps {
  trigger?: React.ReactElement;
  isPremium?: boolean;
  currentTier?: PricingTier | null;
}

export function UpgradeModal({
  trigger,
  isPremium,
  currentTier,
}: UpgradeModalProps): React.JSX.Element {
  const t = useTranslations("premium");
  const isChangingPlan = Boolean(isPremium && currentTier);

  return (
    <Dialog>
      <DialogTrigger render={trigger ?? <Button variant="default" />}>
        {isChangingPlan ? t("changePlan") : t("title")}
        <ArrowUpRight className="size-4" />
      </DialogTrigger>

      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isChangingPlan ? t("changePlan") : t("title")}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>

        <DialogPanel>
          <PremiumUpgradeForm isPremium={isPremium} currentTier={currentTier} />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
