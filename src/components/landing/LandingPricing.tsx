"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { CivyMonogram } from "@/components/brand/CivyLogo";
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

const BILLING_PRICE_MAP: Record<PricingTier, BillingPriceMeta> = {
  monthly: {
    price: PRICE_MONTHLY,
    label: PRICE_LABEL_MONTHLY,
    note: "Cancel anytime with zero lock-in",
    perDay: "$0.17 / day",
    stamp: "Flexible",
    index: 0,
  },
  quarterly: {
    price: PRICE_QUARTERLY,
    label: PRICE_LABEL_QUARTERLY,
    note: "Billed every 3 months",
    perDay: "$0.16 / day",
    stamp: "Most chosen",
    index: 1,
  },
  yearly: {
    price: PRICE_YEARLY,
    label: PRICE_LABEL_YEARLY,
    note: "Save 33% with annual billing",
    perDay: "$0.11 / day",
    stamp: "Best annual value",
    index: 2,
  },
};

const BILLING_OPTIONS: readonly { id: PricingTier; label: string }[] = [
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly" },
  { id: "yearly", label: "Yearly" },
];

const STARTER_FEATURES = [
  "One active resume synced across web and PDF",
  "Core press-grade templates tested against ATS parsers",
  "Unlimited edits and clean vector PDF downloads",
  "Permanent shareable live link under civy.live",
  "Multilingual localization, including right-to-left scripts",
] as const;

const PRO_FEATURES = [
  `Up to ${String(RESUME_LIMITS.PRO_MAX_RESUMES)} tailored resumes organized in folders`,
  "Every Pro template architecture and future layout",
  "AI writing refinement and job-match analysis",
  "Full version history with one-click restore",
  "Link view and PDF download analytics",
] as const;

const PRO_EASTER_NOTES = [
  "Less than one espresso a week.",
  "Cheaper than fixing Word margins at 2 AM.",
  "Zero watermarks. Zero layout surprises.",
] as const;

function StarterPlanCard(): React.JSX.Element {
  return (
    <div className="civy-card-lift flex flex-col rounded-2xl border border-[#E5E3DB] bg-white p-7 sm:p-8">
      <h3 className="text-xl font-bold text-[#0B1215]">Starter</h3>
      <p className="mt-2 min-h-12 text-base text-[#38474E]">
        Everything you need to build, publish, and export a standout resume.
      </p>
      <div className="my-6 flex items-baseline gap-2 tabular-nums">
        <span className="text-4xl font-extrabold text-[#0B1215]">$0</span>
        <span className="text-sm text-[#38474E]">/ forever</span>
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mb-7 inline-flex w-full items-center justify-center rounded-xl border border-[#0B1215] bg-white px-5 py-3 text-sm font-semibold text-[#0B1215] transition-colors hover:bg-[#F7F6F2]"
      >
        Start free
      </StudioTransitionLink>
      <ul className="space-y-3 text-base text-[#38474E]">
        {STARTER_FEATURES.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Check className="mt-1 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
            <span>{feat}</span>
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
  const [noteStep, setNoteStep] = useState(-1);
  const activeEasterNote =
    noteStep >= 0 ? PRO_EASTER_NOTES[noteStep % PRO_EASTER_NOTES.length] : null;

  const handleSpotlightMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${String(Math.round(e.clientX - rect.left))}px`);
    e.currentTarget.style.setProperty("--my", `${String(Math.round(e.clientY - rect.top))}px`);
  };

  return (
    <div
      onPointerMove={handleSpotlightMove}
      className="civy-spotlight-card civy-card-lift group relative flex flex-col overflow-hidden rounded-2xl bg-[#0B1215] p-7 text-[#F7F6F2] shadow-[0_24px_64px_-24px_rgba(11,18,21,0.45)] ring-1 ring-white/10 sm:p-8"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#059669]" />
      <CivyMonogram
        mode="ink"
        decorative
        className="pointer-events-none absolute -right-5 -bottom-6 h-36 w-auto opacity-[0.06] transition-[transform,opacity] duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:opacity-[0.14] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:scale-100"
      />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <h3 className="text-xl font-bold text-[#F7F6F2]">Pro</h3>
        <button
          type="button"
          key={`${tierKey}-stamp`}
          onClick={() => { setNoteStep((prev) => prev + 1); }}
          title="Tap for perspective"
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
        Tailored versions for multiple roles, version snapshots, and link analytics.
      </p>
      <div key={tierKey} className="civy-price-pop relative z-10 mt-6 mb-1.5 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-extrabold text-[#F7F6F2]">${activePricing.price}</span>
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
        <span>Upgrade to Pro</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </StudioTransitionLink>
      <ul className="relative z-10 space-y-3 text-base text-[#E5E3DB]">
        {PRO_FEATURES.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Check className="mt-1 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
            <span>{feat}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LandingPricing(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();
  const [tier, setTier] = useState<PricingTier>("quarterly");
  const activePricing = BILLING_PRICE_MAP[tier];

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
          Simple pricing.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#38474E]">
          Create and export a complete resume at zero cost, or unlock tailored versions, analytics, and history on Pro.
        </p>

        <div
          className="relative mt-7 inline-grid grid-cols-3 rounded-xl border border-[#E5E3DB] bg-white p-1"
          role="tablist"
          aria-label="Billing interval"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 left-1 w-[calc(33.333%-2.66px)] rounded-lg bg-[#0B1215] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ transform: `translateX(${String(activePricing.index * 100)}%)` }}
          />
          {BILLING_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={tier === option.id}
              onClick={() => { setTier(option.id); }}
              className={`relative z-10 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                tier === option.id
                  ? "text-[#F7F6F2]"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p key={tier} className="civy-price-pop mt-2.5 text-xs font-medium text-[#059669]">
          {activePricing.note}
        </p>
      </div>

      <div className="relative mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-2">
        <span aria-hidden="true" className="pointer-events-none absolute -top-3 -left-3 hidden size-3 border-t border-l border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-3 -right-3 hidden size-3 border-t border-r border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 -left-3 hidden size-3 border-b border-l border-[#C8C3B6] sm:block" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-3 -bottom-3 hidden size-3 border-r border-b border-[#C8C3B6] sm:block" />
        <StarterPlanCard />
        <ProPlanCard tierKey={tier} activePricing={activePricing} />
      </div>

      <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-[#38474E]">
        Instant digital access inside your civy.live account after checkout. Self-serve subscription, cancel anytime, 14-day refund window.{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-[#0B1215]">
          Terms of Service
        </Link>
        ,{" "}
        <Link href="/refunds" className="underline underline-offset-2 hover:text-[#0B1215]">
          Refund Policy
        </Link>
        , and{" "}
        <Link href="/legal" className="underline underline-offset-2 hover:text-[#0B1215]">
          Legal Notice
        </Link>
        .
      </p>
    </section>
  );
}
