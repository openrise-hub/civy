"use client";

import type React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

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
        aria-label="Civy home"
      >
        <span>Civy</span>
      </button>

      <nav className="civy-corner-actions" aria-label="Primary actions">
        <button type="button" className="civy-btn-ghost" onClick={onOpenPricing}>
          {t("navPricing")}
        </button>
        <Link href="/login" className="civy-btn-outline">
          {t("navLogIn")}
        </Link>
        <Link href="/dashboard" className="civy-btn-primary">
          {t("pricingFreeCta")}
        </Link>
      </nav>
    </header>
  );
}
