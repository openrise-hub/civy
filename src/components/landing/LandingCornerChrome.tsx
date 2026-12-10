"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";

interface LandingCornerChromeProps {
  visible: boolean;
  onReturnTop: () => void;
  onOpenPricing: () => void;
}

export function LandingCornerChrome({
  visible,
  onReturnTop,
  onOpenPricing,
}: LandingCornerChromeProps): React.JSX.Element {
  const t = useTranslations("landing");

  return (
    <header
      className="civy-corner-chrome"
      data-visible={visible}
      aria-hidden={!visible}
      inert={!visible}
    >
      <button
        type="button"
        className="civy-corner-brand"
        onClick={onReturnTop}
        aria-label="civy.live home"
      >
        <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
      </button>

      <nav className="civy-corner-actions" aria-label="Primary actions">
        <button type="button" className="civy-btn-ghost" onClick={onOpenPricing}>
          {t("navPricing")}
        </button>
        <StudioTransitionLink href="/login" className="civy-btn-outline">
          {t("navLogIn")}
        </StudioTransitionLink>
        <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
          {t("pricingFreeCta")}
        </StudioTransitionLink>
      </nav>
    </header>
  );
}
