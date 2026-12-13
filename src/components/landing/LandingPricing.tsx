"use client";

import type React from "react";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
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
import { useScrollReveal } from "./useScrollReveal";

const BILLING_PRICE_MAP: Record<
  PricingTier,
  { price: string; label: string; note: string }
> = {
  monthly: { price: PRICE_MONTHLY, label: PRICE_LABEL_MONTHLY, note: "Cancel anytime with zero lock-in" },
  quarterly: { price: PRICE_QUARTERLY, label: PRICE_LABEL_QUARTERLY, note: "Save 16% compared to monthly billing" },
  yearly: { price: PRICE_YEARLY, label: PRICE_LABEL_YEARLY, note: "Save 37% with annual billing" },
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
  "Full localization across nine languages, including Arabic",
] as const;

const PRO_FEATURES = [
  "Up to 50 tailored resumes organized in folders",
  "Every Pro template architecture and future layout",
  "AI writing refinement and job-match analysis",
  "Full version history with one-click restore",
  "Link view and PDF download analytics",
] as const;

function StarterPlanCard(): React.JSX.Element {
  return (
    <div className="flex flex-col rounded-2xl border border-[#E5E3DB] bg-white p-7 sm:p-8">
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
  activePricing,
}: {
  activePricing: { price: string; label: string; note: string };
}): React.JSX.Element {
  return (
    <div className="flex flex-col rounded-2xl bg-[#0B1215] p-7 text-[#F7F6F2] shadow-[0_24px_64px_-24px_rgba(11,18,21,0.45)] ring-1 ring-white/10 sm:p-8">
      <h3 className="text-xl font-bold text-[#F7F6F2]">Pro</h3>
      <p className="mt-2 min-h-12 text-base text-[#E5E3DB]/85">
        Tailored versions for multiple roles, version snapshots, and link analytics.
      </p>
      <div className="my-6 flex items-baseline gap-2 tabular-nums">
        <span className="text-4xl font-extrabold text-[#F7F6F2]">${activePricing.price}</span>
        <span className="text-sm text-[#E5E3DB]/75">{activePricing.label}</span>
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mb-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
      >
        <span>Upgrade to Pro</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </StudioTransitionLink>
      <ul className="space-y-3 text-base text-[#E5E3DB]">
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
  const [tier, setTier] = useState<PricingTier>("yearly");
  const activePricing = BILLING_PRICE_MAP[tier];

  return (
    <section
      id="pricing"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal mx-auto max-w-6xl border-t border-[#E5E3DB] px-4 py-20 sm:px-6 md:py-28 lg:px-8"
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
          className="mt-7 inline-flex items-center gap-1 rounded-xl border border-[#E5E3DB] bg-white p-1"
          role="tablist"
          aria-label="Billing interval"
        >
          {BILLING_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={tier === option.id}
              onClick={() => { setTier(option.id); }}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                tier === option.id
                  ? "bg-[#0B1215] text-[#F7F6F2]"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p className="mt-2.5 text-xs font-medium text-[#059669]">{activePricing.note}</p>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-2">
        <StarterPlanCard />
        <ProPlanCard activePricing={activePricing} />
      </div>
    </section>
  );
}
