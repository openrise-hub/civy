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
  trigger?: React.ReactElement | null;
  isPremium?: boolean;
  currentTier?: PricingTier | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function UpgradeModal({
  trigger,
  isPremium,
  currentTier,
  open,
  onOpenChange,
}: UpgradeModalProps): React.JSX.Element {
  const t = useTranslations("premium");
  const isChangingPlan = Boolean(isPremium && currentTier);
  const controlledProps = {
    ...(open !== undefined ? { open } : {}),
    ...(onOpenChange ? { onOpenChange } : {}),
  };

  return (
    <Dialog {...controlledProps}>
      {trigger !== null ? (
        <DialogTrigger render={trigger ?? <Button variant="default" />}>
          {isChangingPlan ? t("changePlan") : t("title")}
          <ArrowUpRight className="size-4" />
        </DialogTrigger>
      ) : null}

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
