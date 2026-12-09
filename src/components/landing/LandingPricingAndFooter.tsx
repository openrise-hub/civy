"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import {
  PRICE_LABEL_MONTHLY,
  PRICE_LABEL_QUARTERLY,
  PRICE_LABEL_YEARLY,
  PRICE_MONTHLY,
  PRICE_QUARTERLY,
  PRICE_YEARLY,
} from "@/constants/pricing";
import type { PricingTier } from "@/lib/billing/plans";

const BILLING_PRICE_MAP: Record<PricingTier, { price: string; label: string }> = {
  monthly: { price: PRICE_MONTHLY, label: PRICE_LABEL_MONTHLY },
  quarterly: { price: PRICE_QUARTERLY, label: PRICE_LABEL_QUARTERLY },
  yearly: { price: PRICE_YEARLY, label: PRICE_LABEL_YEARLY },
};

const BILLING_OPTIONS = [
  { id: "monthly", labelKey: "pricingMonthly", badge: false },
  { id: "quarterly", labelKey: "pricingQuarterly", badge: false },
  { id: "yearly", labelKey: "pricingYearly", badge: true },
] as const;

const FAQ_KEYS = [
  { q: "faqFreeQ", a: "faqFreeA" },
  { q: "faqAtsQ", a: "faqAtsA" },
  { q: "faqCancelQ", a: "faqCancelA" },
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

function PricingCards({ activePricing }: { activePricing: { price: string; label: string } }): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
      <div className="bg-white/5 border border-white/10 rounded-[32px] p-10 flex flex-col h-full shadow-lg">
        <h3 className="text-2xl font-bold text-white mb-2">{t("pricingFreeTitle")}</h3>
        <p className="text-white/50 text-sm mb-6 h-10">{t("pricingFreeDesc")}</p>
        <div className="mb-8">
          <span className="text-5xl font-extrabold text-white">$0</span>
          <span className="text-white/50">{t("pricingFreeForever")}</span>
        </div>
        <Link
          href="/dashboard"
          className="w-full py-4 flex justify-center rounded-xl border-2 border-white/20 text-white font-bold hover:bg-white/10 transition-colors mb-10"
        >
          {t("pricingFreeCta")}
        </Link>
        <div className="space-y-4 flex-1">
          <p className="text-xs uppercase tracking-wider font-bold text-white/40 mb-4 border-b border-white/10 pb-2">
            {t("pricingFreeFeaturesLabel")}
          </p>
          {FREE_FEATURE_KEYS.map((key) => (
            <div key={key} className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-white/40" />
              <span className="text-white/80 text-sm font-medium">{t(key)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[var(--landing-brand)] border border-[var(--landing-accent)]/30 rounded-[32px] p-10 flex flex-col relative h-full shadow-2xl">
        <div className="absolute top-0 right-10 transform -translate-y-1/2 bg-yellow-500 text-[var(--landing-brand)] text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full flex items-center gap-1 shadow-md">
          {t("pricingProBadge")}
        </div>
        <h3 className="text-2xl font-bold text-white mb-2">{t("pricingProTitle")}</h3>
        <p className="text-white/70 text-sm mb-6 h-10">{t("pricingProDesc")}</p>
        <div className="mb-8 flex items-baseline gap-2">
          <span className="text-5xl font-extrabold text-[var(--landing-accent)]">
            ${activePricing.price}
          </span>
          <span className="text-white/50">{activePricing.label}</span>
        </div>
        <Link
          href="/dashboard"
          className="w-full flex justify-center py-4 rounded-xl bg-[var(--landing-accent)] text-[var(--landing-brand)] font-bold hover:bg-[#c5f0a4] transition-colors mb-10 shadow-lg"
        >
          {t("pricingProCta")}
        </Link>
        <div className="space-y-4 flex-1">
          <p className="text-xs uppercase tracking-wider font-bold text-[var(--landing-accent)]/60 mb-4 border-b border-white/10 pb-2">
            {t("pricingProFeaturesLabel")}
          </p>
          {PRO_FEATURE_KEYS.map((key) => (
            <div key={key} className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[var(--landing-accent)]" />
              <span className="text-white text-sm font-medium">{t(key)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LandingFaqSection(): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <section id="faq" className="py-24 px-6 bg-white">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-extrabold text-[var(--landing-brand)] mb-4">{t("faqTitle")}</h2>
          <p className="text-[var(--landing-muted)] text-lg">{t("faqSubtitle")}</p>
        </div>

        <div className="space-y-6">
          {FAQ_KEYS.map((faq) => (
            <div
              key={faq.q}
              className="bg-[var(--landing-bg)] rounded-2xl p-6 border border-gray-100 hover:border-gray-200 transition-colors"
            >
              <h3 className="text-xl font-bold text-[var(--landing-brand)] mb-2 flex items-center justify-between">
                {t(faq.q)}
              </h3>
              <p className="text-[var(--landing-muted)] leading-relaxed">{t(faq.a)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LandingFooter(): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <footer className="bg-[var(--landing-footer)] pt-24 pb-8 px-6 text-white relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[var(--landing-brand)] via-[var(--landing-accent)] to-[var(--landing-brand)]" />

      <div className="max-w-4xl mx-auto text-center mb-20 flex flex-col items-center">
        <h2 className="text-4xl md:text-5xl font-extrabold mb-6">{t("footerCtaTitle")}</h2>
        <p className="text-white/60 text-lg mb-10 max-w-2xl mx-auto">{t("footerCtaDesc")}</p>
        <Link
          href="/dashboard"
          className="px-10 py-5 bg-[var(--landing-accent)] flex justify-center text-[var(--landing-brand)] rounded-full font-extrabold text-lg hover:bg-[#c5f0a4] transition-colors shadow-lg max-w-max mx-auto"
        >
          {t("footerCtaButton")}
        </Link>
      </div>

      <div className="max-w-7xl mx-auto border-t border-white/10 pt-12 flex flex-col md:flex-row justify-between items-start gap-12">
        <div className="max-w-sm">
          <div className="flex items-center gap-2 mb-6">
            <img src="/logo-text-w.svg" alt="Civy" className="h-8 w-auto" />
          </div>
          <p className="text-white/40 text-sm leading-relaxed mb-6">{t("footerContactDesc")}</p>
          <div className="text-white/80 text-sm font-medium">{t("footerContactEmail")}</div>
        </div>

        <div className="flex gap-16 flex-wrap">
          <div>
            <h4 className="text-white font-bold mb-6">{t("footerProduct")}</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><a href="#" className="hover:text-white transition-colors">{t("footerTemplates")}</a></li>
              <li><a href="#features" className="hover:text-white transition-colors">{t("footerFeatures")}</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">{t("footerPricing")}</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">{t("footerCompany")}</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><a href="#" className="hover:text-white transition-colors">{t("footerAbout")}</a></li>
              <li><a href="#" className="hover:text-white transition-colors">{t("footerCustomers")}</a></li>
              <li><a href="#" className="hover:text-white transition-colors">{t("footerNewsroom")}</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">{t("footerLegal")}</h4>
            <ul className="space-y-4 text-sm text-white/50">
              <li><a href="#" className="hover:text-white transition-colors">{t("footerTerms")}</a></li>
              <li><a href="#" className="hover:text-white transition-colors">{t("footerPrivacy")}</a></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-white/5 text-center md:text-left text-xs text-white/30 flex flex-col md:flex-row justify-between items-center gap-4">
        <p>{t("footerCopyright")}</p>
        <div className="flex gap-4">
          <a
            href="https://linkedin.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="LinkedIn"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </a>
          <a
            href="https://twitter.com"
            target="_blank"
            rel="noopener noreferrer"
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="X (formerly Twitter)"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932L18.901 1.153zM17.61 20.644h2.039L6.486 3.24H4.298l13.312 17.404z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}

export function LandingPricingAndFooter(): React.JSX.Element {
  const t = useTranslations("landing");
  const [billing, setBilling] = useState<PricingTier>("monthly");

  return (
    <>
      <section id="pricing" className="bg-[var(--landing-text)] py-24 px-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[var(--landing-brand)]/20 transform skew-x-12 translate-x-32" />
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6">{t("pricingTitle")}</h2>
            <p className="text-[var(--landing-muted)] text-lg max-w-xl mx-auto mb-10">{t("pricingSubtitle")}</p>

            <div className="inline-flex items-center bg-white/10 p-1 rounded-full border border-white/5">
              {BILLING_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`px-6 py-2.5 rounded-full text-sm font-bold transition-colors flex items-center gap-2 ${
                    billing === option.id
                      ? "bg-[var(--landing-brand)] text-white shadow-md"
                      : "text-white/60 hover:text-white"
                  }`}
                  onClick={() => {
                    setBilling(option.id);
                  }}
                >
                  {t(option.labelKey)}
                  {option.badge ? (
                    <span className="bg-[var(--landing-accent)] text-[var(--landing-brand)] text-[10px] px-2 py-0.5 rounded-full ml-1">
                      {t("pricingSave")}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <PricingCards activePricing={BILLING_PRICE_MAP[billing]} />
        </div>
      </section>

      <LandingFaqSection />
      <LandingFooter />
    </>
  );
}
