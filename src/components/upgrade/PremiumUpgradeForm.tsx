"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js/sdk-v5";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { CheckIcon, CreditCardIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { changeSubscriptionTier, getPricingPlans } from "@/lib/profile/actions";
import { getGumroadProductUrl, isGumroadConfigured } from "@/lib/gumroad";
import type { PricingTier } from "@/lib/billing/plans";
import { useUser } from "@/contexts/UserContext";

export type { PricingTier };

interface PremiumUpgradeFormProps {
  isPremium?: boolean | undefined;
  currentTier?: PricingTier | null | undefined;
  onSuccess?: () => void;
}

const PLAN_IDS: Record<PricingTier, string> = {
  monthly: process.env.NEXT_PUBLIC_PAYPAL_PLAN_MONTHLY ?? "",
  quarterly: process.env.NEXT_PUBLIC_PAYPAL_PLAN_QUARTERLY ?? "",
  yearly: process.env.NEXT_PUBLIC_PAYPAL_PLAN_YEARLY ?? "",
};

const TIER_ORDER: readonly PricingTier[] = ["monthly", "quarterly", "yearly"];

function PricingTierGrid({
  selectedTier,
  onSelectTier,
  pricing,
  planLabels,
  isChangingPlan,
  currentTier,
  bestValueLabel,
  currentTierLabel,
  billedLabel,
}: {
  selectedTier: PricingTier;
  onSelectTier: (tier: PricingTier) => void;
  pricing: Record<PricingTier, string> | null;
  planLabels: Record<PricingTier, string>;
  isChangingPlan: boolean;
  currentTier: PricingTier | null | undefined;
  bestValueLabel: string;
  currentTierLabel: string;
  billedLabel: (cycle: string) => string;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {TIER_ORDER.map((tier) => {
        const label = planLabels[tier];
        return (
          <button
            key={tier}
            type="button"
            onClick={() => {
              onSelectTier(tier);
            }}
            className={cn(
              "relative rounded-xl border p-4 text-start transition-[border-color,background-color,box-shadow,opacity] duration-150",
              selectedTier === tier
                ? "border-primary bg-primary/5 ring-2 ring-primary"
                : "border-border hover:border-primary/50",
              isChangingPlan && tier === currentTier && "opacity-60",
            )}
          >
            {tier === "yearly" ? (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-max rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                {bestValueLabel}
              </span>
            ) : null}
            {isChangingPlan && tier === currentTier ? (
              <span className="absolute -top-2.5 end-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                {currentTierLabel}
              </span>
            ) : null}
            <div className="text-sm font-medium">{label}</div>
            <div className="mt-1 text-2xl font-bold">
              {pricing ? `$${pricing[tier]}` : "..."}
            </div>
            <div className="text-xs text-muted-foreground w-max">
              {billedLabel(label.toLowerCase())}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function CheckoutOptions({
  selectedTier,
  pricing,
  userId,
  paypalClientId,
  isProcessing,
  onApprove,
  subscribeLabel,
  perMonthLabel,
  payWithCardLabel,
  paymentErrorLabel,
  tryAgainLabel,
  paypalNotConfiguredLabel,
}: {
  selectedTier: PricingTier;
  pricing: Record<PricingTier, string> | null;
  userId: string | undefined;
  paypalClientId: string | undefined;
  isProcessing: boolean;
  onApprove: (subscriptionId: string) => Promise<void>;
  subscribeLabel: string;
  perMonthLabel: string;
  payWithCardLabel: string;
  paymentErrorLabel: string;
  tryAgainLabel: string;
  paypalNotConfiguredLabel: string;
}): React.JSX.Element {
  const productUrl = isGumroadConfigured() ? getGumroadProductUrl(selectedTier) : null;
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <>
      {productUrl ? (
        <div className="space-y-3">
          <a
            href={userId ? `${productUrl}?custom_user_id=${encodeURIComponent(userId)}` : productUrl}
            data-gumroad-single-product="true"
            data-gumroad-redirect-url={`${origin}/api/gumroad/activate?user_id=${encodeURIComponent(userId ?? "")}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <CreditCardIcon className="size-4" />
            {subscribeLabel} ${pricing ? pricing[selectedTier] : "..."}
            {perMonthLabel}
          </a>
          <p className="text-center text-xs text-muted-foreground">{payWithCardLabel}</p>
        </div>
      ) : null}

      {paypalClientId ? (
        <PayPalScriptProvider
          options={{ clientId: paypalClientId, vault: true, intent: "subscription" }}
        >
          <div className="min-h-[150px]">
            <PayPalButtons
              style={{ shape: "rect", color: "gold", layout: "vertical", label: "subscribe" }}
              disabled={isProcessing}
              createSubscription={(_data, actions) =>
                actions.subscription.create({
                  plan_id: PLAN_IDS[selectedTier],
                  ...(userId ? { custom_id: userId } : {}),
                })
              }
              onApprove={async (data) => {
                if (data.subscriptionID) {
                  await onApprove(data.subscriptionID);
                }
              }}
              onError={() => {
                toastManager.add({
                  type: "error",
                  title: paymentErrorLabel,
                  description: tryAgainLabel,
                });
              }}
            />
          </div>
        </PayPalScriptProvider>
      ) : (
        <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-center text-sm text-muted-foreground">
          {paypalNotConfiguredLabel}
        </div>
      )}
    </>
  );
}

function getChangePlanLabel(
  isProcessing: boolean,
  canChangePlan: boolean,
  t: ReturnType<typeof useTranslations>,
): string {
  if (isProcessing) return t("processing");
  return canChangePlan ? t("changePlan") : t("currentTier");
}

function useUpgradeActions(
  selectedTier: PricingTier,
  onSuccess: (() => void) | undefined,
  t: ReturnType<typeof useTranslations>,
): {
  isProcessing: boolean;
  handleApprove: (subscriptionId: string) => Promise<void>;
  handleChangePlan: () => Promise<void>;
} {
  const [isProcessing, setIsProcessing] = useState(false);

  const finishSuccess = (): void => {
    if (onSuccess) onSuccess();
    else window.location.reload();
  };

  const handleApprove = async (subscriptionId: string): Promise<void> => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/paypal/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId, tier: selectedTier }),
      });
      if (!response.ok) throw new Error("Failed to activate subscription");
      toastManager.add({ type: "success", title: t("welcomeToPro"), description: t("subscriptionActive") });
      finishSuccess();
    } catch {
      toastManager.add({ type: "error", title: t("subscriptionFailed"), description: t("contactSupport") });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChangePlan = async (): Promise<void> => {
    setIsProcessing(true);
    try {
      const result = await changeSubscriptionTier(selectedTier);
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      if (result.approvalUrl) {
        window.location.assign(result.approvalUrl);
        return;
      }
      toastManager.add({ type: "success", title: t("planChanged") });
      finishSuccess();
    } catch {
      toastManager.add({ type: "error", title: t("failedToChangePlan"), description: t("tryAgain") });
    } finally {
      setIsProcessing(false);
    }
  };

  return { isProcessing, handleApprove, handleChangePlan };
}

export function PremiumUpgradeForm({
  isPremium,
  currentTier,
  onSuccess,
}: PremiumUpgradeFormProps): React.JSX.Element {
  const t = useTranslations("premium");
  const { profile: userProfile } = useUser();
  const [selectedTier, setSelectedTier] = useState<PricingTier>("quarterly");
  const [pricing, setPricing] = useState<Record<PricingTier, string> | null>(null);
  const { isProcessing, handleApprove, handleChangePlan } = useUpgradeActions(selectedTier, onSuccess, t);

  useEffect(() => {
    let isMounted = true;
    void getPricingPlans().then((data) => {
      if (isMounted) setPricing(data);
    });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!document.querySelector('script[src="https://assets.gumroad.com/js/gumroad.js"]')) {
      const script = document.createElement("script");
      script.src = "https://assets.gumroad.com/js/gumroad.js";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  const isChangingPlan = Boolean(isPremium && currentTier);
  const canChangePlan = isChangingPlan && selectedTier !== currentTier;
  const planLabels = { monthly: t("monthly"), quarterly: t("quarterly"), yearly: t("yearly") };
  const features = [t("features.resumes"), t("features.templates"), t("features.history"), t("features.support")];

  return (
    <div className="space-y-6">
      <PricingTierGrid
        selectedTier={selectedTier}
        onSelectTier={setSelectedTier}
        pricing={pricing}
        planLabels={planLabels}
        isChangingPlan={isChangingPlan}
        currentTier={currentTier}
        bestValueLabel={t("bestValue")}
        currentTierLabel={t("currentTier")}
        billedLabel={(cycle) => t("billed", { cycle })}
      />

      <div className="rounded-lg border bg-muted/30 p-4">
        <h4 className="mb-3 text-sm font-medium">{t("whatYouGet")}</h4>
        <ul className="space-y-2">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-2 text-sm">
              <CheckIcon className="size-4 text-green-500" />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      {isChangingPlan ? (
        <Button onClick={() => { void handleChangePlan(); }} disabled={!canChangePlan || isProcessing} className="w-full">
          {getChangePlanLabel(isProcessing, canChangePlan, t)}
        </Button>
      ) : (
        <CheckoutOptions
          selectedTier={selectedTier}
          pricing={pricing}
          userId={userProfile?.id}
          paypalClientId={process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}
          isProcessing={isProcessing}
          onApprove={handleApprove}
          subscribeLabel={t("subscribe")}
          perMonthLabel={t("perMonth")}
          payWithCardLabel={t("payWithCard")}
          paymentErrorLabel={t("paymentError")}
          tryAgainLabel={t("tryAgain")}
          paypalNotConfiguredLabel={t("paypalNotConfigured")}
        />
      )}
    </div>
  );
}
