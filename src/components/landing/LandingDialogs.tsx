"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import {
  PRICE_LABEL_MONTHLY,
  PRICE_LABEL_QUARTERLY,
  PRICE_LABEL_YEARLY,
  PRICE_MONTHLY,
  PRICE_QUARTERLY,
  PRICE_YEARLY,
} from "@/constants/pricing";
import type { PricingTier } from "@/lib/billing/plans";

export type LandingDialogKind = "none" | "pricing" | "faq";

const BILLING_PRICE_MAP: Record<PricingTier, { price: string; label: string }> = {
  monthly: { price: PRICE_MONTHLY, label: PRICE_LABEL_MONTHLY },
  quarterly: { price: PRICE_QUARTERLY, label: PRICE_LABEL_QUARTERLY },
  yearly: { price: PRICE_YEARLY, label: PRICE_LABEL_YEARLY },
};

const BILLING_OPTIONS = [
  { id: "monthly", labelKey: "pricingMonthly", hasBadge: false },
  { id: "quarterly", labelKey: "pricingQuarterly", hasBadge: false },
  { id: "yearly", labelKey: "pricingYearly", hasBadge: true },
] as const;

const FREE_FEATURE_KEYS = [
  "pricingFreeFeature1",
  "pricingFreeFeature2",
  "pricingFreeFeature3",
  "pricingFreeFeature4",
] as const;

const PRO_FEATURE_KEYS = [
  "pricingProFeature1",
  "pricingProFeature2",
  "pricingProFeature3",
  "pricingProFeature4",
  "pricingProFeature5",
  "pricingProFeature6",
] as const;

const FAQ_KEYS = [
  { q: "faqFreeQ", a: "faqFreeA" },
  { q: "faqAtsQ", a: "faqAtsA" },
  { q: "faqCancelQ", a: "faqCancelA" },
] as const;

interface ModalShellProps {
  open: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({
  open,
  title,
  subtitle,
  onClose,
  children,
}: ModalShellProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>): void => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="civy-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      aria-label={title}
    >
      <div className="civy-dialog-body">
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#38474E]">
          <div>
            <div className="h-1.5 w-12 bg-[#059669] civy-fin-tab mb-3" aria-hidden="true" />
            <h2
              className="text-3xl md:text-4xl font-extrabold tracking-[-0.03em] text-[#F7F6F2]"
              style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
            >
              {title}
            </h2>
            <p className="mt-2 text-sm text-[#E5E3DB] max-w-xl">{subtitle}</p>
          </div>
          <button
            type="button"
            className="civy-dialog-close shrink-0"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="pt-6">{children}</div>
      </div>
    </dialog>
  );
}

function PricingDialogContent({ onNavigate }: { onNavigate: () => void }): React.JSX.Element {
  const t = useTranslations("landing");
  const [billing, setBilling] = useState<PricingTier>("yearly");
  const activePricing = BILLING_PRICE_MAP[billing];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {BILLING_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => {
              setBilling(option.id);
            }}
            className="civy-locale-chip"
            data-active={billing === option.id}
          >
            <span>{t(option.labelKey)}</span>
            {option.hasBadge ? <span className="ml-1.5 opacity-80">({t("pricingSave")})</span> : null}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="border border-[#38474E] bg-[#0B1215] p-6 flex flex-col">
          <h3 className="text-xl font-bold text-[#F7F6F2]">{t("pricingFreeTitle")}</h3>
          <p className="mt-1.5 text-sm text-[#E5E3DB] min-h-10">{t("pricingFreeDesc")}</p>
          <div className="mt-5 mb-6 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-4xl font-extrabold text-[#F7F6F2]">$0</span>
            <span className="text-sm text-[#E5E3DB]">{t("pricingFreeForever")}</span>
          </div>
          <StudioTransitionLink href="/dashboard" onClick={onNavigate} className="civy-btn-outline w-full mb-6">
            {t("pricingFreeCta")}
          </StudioTransitionLink>
          <ul className="space-y-2.5 text-sm text-[#E5E3DB]">
            {FREE_FEATURE_KEYS.map((key) => (
              <li key={key} className="flex items-start gap-2.5">
                <Check className="size-4 mt-0.5 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[#059669] bg-[#0B1215] p-6 flex flex-col civy-fin-cut-tr">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-[#F7F6F2]">{t("pricingProTitle")}</h3>
            <span className="civy-fin-tab bg-[#059669] px-3.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#F7F6F2]">
              {t("pricingProBadge")}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#E5E3DB] min-h-10">{t("pricingProDesc")}</p>
          <div className="mt-5 mb-6 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-4xl font-extrabold text-[#059669]">${activePricing.price}</span>
            <span className="text-sm text-[#E5E3DB]">{activePricing.label}</span>
          </div>
          <StudioTransitionLink href="/dashboard" onClick={onNavigate} className="civy-btn-primary w-full mb-6">
            {t("pricingProCta")}
          </StudioTransitionLink>
          <ul className="space-y-2.5 text-sm text-[#F7F6F2]">
            {PRO_FEATURE_KEYS.map((key) => (
              <li key={key} className="flex items-start gap-2.5">
                <Check className="size-4 mt-0.5 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FaqDialogContent(): React.JSX.Element {
  const t = useTranslations("landing");

  return (
    <div className="space-y-4">
      {FAQ_KEYS.map((faq) => (
        <div
          key={faq.q}
          className="border border-[#38474E] bg-[#0B1215] p-5"
        >
          <h3 className="text-base font-bold text-[#F7F6F2]">{t(faq.q)}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#E5E3DB]">{t(faq.a)}</p>
        </div>
      ))}
      <div className="pt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#E5E3DB]">
        <span>{t("footerContactDesc")}</span>
        <a href="mailto:hello@civy.live" className="text-[#059669] font-bold hover:underline">
          {t("footerContactEmail")}
        </a>
      </div>
    </div>
  );
}

interface LandingDialogsProps {
  activeDialog: LandingDialogKind;
  onClose: () => void;
}

export function LandingDialogs({ activeDialog, onClose }: LandingDialogsProps): React.JSX.Element {
  const t = useTranslations("landing");

  return (
    <>
      <ModalShell
        open={activeDialog === "pricing"}
        title={t("pricingTitle")}
        subtitle={t("pricingSubtitle")}
        onClose={onClose}
      >
        <PricingDialogContent onNavigate={onClose} />
      </ModalShell>

      <ModalShell
        open={activeDialog === "faq"}
        title={t("faqTitle")}
        subtitle={t("faqSubtitle")}
        onClose={onClose}
      >
        <FaqDialogContent />
      </ModalShell>
    </>
  );
}
