"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check } from "lucide-react";
import { CivyMonogram } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { PRICE_MONTHLY, PRICE_QUARTERLY, PRICE_YEARLY } from "@/constants/pricing";
import type { PricingTier } from "@/lib/billing/plans";
import { RESUME_LIMITS } from "@/constants/limits";
import { useScrollReveal } from "./useScrollReveal";

interface BillingPriceMeta {
  price: string;
  label: string;
  note: string;
  perDay: string;
  stamp: string;
  index: number;
}

const BILLING_TIERS: readonly PricingTier[] = ["monthly", "quarterly", "yearly"];
const STARTER_FEATURE_KEYS = [
  "starterFeature1",
  "starterFeature2",
  "starterFeature3",
  "starterFeature4",
  "starterFeature5",
] as const;
const STARTER_PHONE_FEATURE_COUNT = 3;
const EASTER_NOTE_KEYS = ["easterNote1", "easterNote2", "easterNote3"] as const;

function StarterPlanCard(): React.JSX.Element {
  const t = useTranslations("landing.pricing");

  return (
    <div className="civy-card-lift flex flex-col rounded-2xl border border-[#E5E3DB] bg-white p-7 max-md:order-last max-md:bg-[#F7F6F2] max-md:p-5 sm:p-8">
      <h3 className="text-xl font-bold text-[#0B1215] max-md:text-lg">{t("starterTitle")}</h3>
      <p className="mt-2 min-h-12 text-base text-[#38474E] max-md:mt-1 max-md:min-h-0 max-md:text-sm">
        {t("starterDesc")}
      </p>
      <div className="my-6 flex items-baseline gap-2 tabular-nums max-md:my-4">
        <span dir="ltr" className="text-4xl font-extrabold text-[#0B1215] max-md:text-2xl">$0</span>
        <span className="text-sm text-[#38474E]">{t("foreverPeriod")}</span>
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mb-7 inline-flex w-full items-center justify-center rounded-xl border border-[#0B1215] bg-white px-5 py-3 text-sm font-semibold text-[#0B1215] transition-colors hover:bg-[#F7F6F2] max-md:mb-4 max-md:min-h-11"
      >
        {t("starterCta")}
      </StudioTransitionLink>
      <ul className="space-y-3 text-base text-[#38474E] max-md:space-y-2 max-md:text-sm">
        {STARTER_FEATURE_KEYS.map((key, idx) => (
          <li key={key} className={`flex items-start gap-2.5 ${idx >= STARTER_PHONE_FEATURE_COUNT ? "max-md:hidden" : ""}`}>
            <Check className="mt-1 size-4 shrink-0 text-[#059669] max-md:mt-0.5" aria-hidden="true" />
            <span>{t(key)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProPlanCard({
  tierKey,
  activePricing,
}: {
  tierKey: PricingTier;
  activePricing: BillingPriceMeta;
}): React.JSX.Element {
  const t = useTranslations("landing.pricing");
  const [noteStep, setNoteStep] = useState(-1);
  const easterKey = noteStep >= 0 ? EASTER_NOTE_KEYS[noteStep % EASTER_NOTE_KEYS.length] : null;
  const activeEasterNote = easterKey ? t(easterKey) : null;

  const handleSpotlightMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${String(Math.round(e.clientX - rect.left))}px`);
    e.currentTarget.style.setProperty("--my", `${String(Math.round(e.clientY - rect.top))}px`);
  };

  const proFeatures = [
    t("proFeature1", { maxResumes: RESUME_LIMITS.PRO_MAX_RESUMES }),
    t("proFeature2"),
    t("proFeature3"),
    t("proFeature4"),
    t("proFeature5"),
  ];

  return (
    <div
      onPointerMove={handleSpotlightMove}
      className="civy-spotlight-card civy-card-lift group relative flex flex-col overflow-hidden rounded-2xl bg-[#0B1215] p-7 text-[#F7F6F2] shadow-[0_24px_64px_-24px_rgba(11,18,21,0.45)] ring-1 ring-white/10 sm:p-8"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#059669]" />
      <CivyMonogram
        mode="ink"
        decorative
        className="pointer-events-none absolute -end-5 -bottom-6 h-36 w-auto opacity-[0.06] transition-[transform,opacity] duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:opacity-[0.14] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:scale-100"
      />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-[#F7F6F2]">{t("proTitle")}</h3>
        <button
          type="button"
          key={`${tierKey}-stamp`}
          onClick={() => { setNoteStep((prev) => prev + 1); }}
          title={t("tapPerspectiveTitle")}
          className="civy-price-pop civy-press inline-flex cursor-pointer items-center gap-2 text-xs font-semibold tracking-wide text-[#E5E3DB] transition-colors hover:text-[#F7F6F2]"
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 bg-[#059669] transition-transform duration-200 group-hover:rotate-45"
          />
          <span>{activePricing.stamp}</span>
        </button>
      </div>
      <p className="relative z-10 mt-2 min-h-12 text-base text-[#E5E3DB]/85">
        {t("proDesc")}
      </p>
      <div key={tierKey} className="civy-price-pop relative z-10 mt-6 mb-1.5 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
        <div className="flex items-baseline gap-2">
          <span dir="ltr" className="text-4xl font-extrabold text-[#F7F6F2]">${activePricing.price}</span>
          <span className="text-sm text-[#E5E3DB]/75">{activePricing.label}</span>
        </div>
        <span className="text-xs font-medium text-[#96A7AF]">{activePricing.perDay}</span>
      </div>
      <div className="relative z-10 mb-4 min-h-5">
        {activeEasterNote ? (
          <p key={noteStep} className="civy-price-pop inline-flex items-center gap-2 text-xs font-medium text-[#E5E3DB]/85">
            <span aria-hidden="true" className="size-1.5 shrink-0 bg-[#059669]" />
            <span>{activeEasterNote}</span>
          </p>
        ) : null}
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press relative z-10 mb-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
      >
        <span>{t("proCta")}</span>
        <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
      </StudioTransitionLink>
      <ul className="relative z-10 space-y-3 text-base text-[#E5E3DB]">
        {proFeatures.map((feat, idx) => (
          <li key={String(idx)} className="flex items-start gap-2.5">
            <Check className="mt-1 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
            <span>{feat}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function buildPriceMap(t: ReturnType<typeof useTranslations>): Record<PricingTier, BillingPriceMeta> {
  return {
    monthly: {
      price: PRICE_MONTHLY,
      label: t("monthlyPeriod"),
      note: t("monthlyNote"),
      perDay: t("monthlyPerDay"),
      stamp: t("monthlyStamp"),
      index: 0,
    },
    quarterly: {
      price: PRICE_QUARTERLY,
      label: t("quarterlyPeriod"),
      note: t("quarterlyNote"),
      perDay: t("quarterlyPerDay"),
      stamp: t("quarterlyStamp"),
      index: 1,
    },
    yearly: {
      price: PRICE_YEARLY,
      label: t("yearlyPeriod"),
      note: t("yearlyNote"),
      perDay: t("yearlyPerDay"),
      stamp: t("yearlyStamp"),
      index: 2,
    },
  };
}

export function LandingPricing(): React.JSX.Element {
  const t = useTranslations("landing.pricing");
  const isRtl = useLocale() === "ar";
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  const [tier, setTier] = useState<PricingTier>("quarterly");

  const activePricing = buildPriceMap(t)[tier];

  return (
    <section
      id="pricing"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal mx-auto max-w-6xl px-4 pt-8 pb-14 sm:px-6 md:pt-10 md:pb-16 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          {t("heading")}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#38474E]">
          {t("subtitle")}
        </p>

        <div
          className="relative mt-7 inline-grid grid-cols-3 rounded-xl border border-[#E5E3DB] bg-white p-1"
          role="tablist"
          aria-label={t("intervalAria")}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 start-1 w-[calc(33.333%-2.66px)] rounded-lg bg-[#0B1215] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ transform: `translateX(${String((isRtl ? -1 : 1) * activePricing.index * 100)}%)` }}
          />
          {BILLING_TIERS.map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={tier === option}
              onClick={() => { setTier(option); }}
              className={`relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                tier === option
                  ? "text-[#F7F6F2]"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              {t(option)}
            </button>
          ))}
        </div>

        <p key={tier} className="civy-price-pop mt-2.5 text-xs font-medium text-[#059669]">
          {activePricing.note}
        </p>
      </div>

      <div className="relative mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-8 max-md:mt-8 max-md:gap-5 md:grid-cols-2">
        <span aria-hidden="true" className="pointer-events-none absolute -top-3 -start-3 hidden size-3 border-t border-s border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-3 -end-3 hidden size-3 border-t border-e border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 -start-3 hidden size-3 border-b border-s border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -end-3 -bottom-3 hidden size-3 border-e border-b border-[#C8C3B6] sm:block" />
        <StarterPlanCard />
        <ProPlanCard tierKey={tier} activePricing={activePricing} />
      </div>

      <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-[#38474E]">
        {t.rich("footnote", {
          terms: (chunks) => (
            <Link href="/terms" className="underline underline-offset-2 hover:text-[#0B1215]">
              {chunks}
            </Link>
          ),
          refunds: (chunks) => (
            <Link href="/refunds" className="underline underline-offset-2 hover:text-[#0B1215]">
              {chunks}
            </Link>
          ),
          legal: (chunks) => (
            <Link href="/legal" className="underline underline-offset-2 hover:text-[#0B1215]">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </section>
  );
}
