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

const BILLING_PRICE_MAP: Record<PricingTier, { price: string; label: string }> = {
  monthly: { price: PRICE_MONTHLY, label: PRICE_LABEL_MONTHLY },
  quarterly: { price: PRICE_QUARTERLY, label: PRICE_LABEL_QUARTERLY },
  yearly: { price: PRICE_YEARLY, label: PRICE_LABEL_YEARLY },
};

const BILLING_OPTIONS: readonly { id: PricingTier; label: string; badge?: string }[] = [
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly" },
  { id: "yearly", label: "Yearly", badge: "Save 35%" },
];

const STARTER_FEATURES = [
  "1 active resume synced across web and PDF",
  "Core ATS-tested press templates",
  "Unlimited edits & instant vector PDF downloads",
  "Permanent shareable live link",
  "Full 9-language localization (including RTL Arabic)",
] as const;

const PRO_FEATURES = [
  "Up to 50 tailored resumes & smart folders",
  "All Pro architectural templates & future releases",
  "AI writing refinement & ATS job-match analysis",
  "Full resume version history with 1-click restore",
  "Link view & PDF download analytics",
  "Priority email support",
] as const;

function StarterPlanCard(): React.JSX.Element {
  return (
    <div className="flex flex-col rounded-2xl border border-[#E5E3DB] bg-white p-7 sm:p-8">
      <h3 className="text-xl font-bold text-[#0B1215]">Starter</h3>
      <p className="mt-1.5 min-h-10 text-sm text-[#38474E]">
        Everything you need to craft and export a clean, standout resume forever.
      </p>
      <div className="my-6 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-4xl font-extrabold text-[#0B1215]">$0</span>
        <span className="text-sm text-[#38474E]">/forever</span>
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mb-6 inline-flex w-full items-center justify-center rounded-xl border border-[#0B1215] bg-white px-5 py-3 text-sm font-semibold text-[#0B1215] transition-colors hover:bg-[#F7F6F2]"
      >
        Get started free
      </StudioTransitionLink>
      <ul className="space-y-3 text-sm text-[#38474E]">
        {STARTER_FEATURES.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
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
  activePricing: { price: string; label: string };
}): React.JSX.Element {
  return (
    <div className="civy-fin-cut-tr flex flex-col rounded-2xl border-2 border-[#059669] bg-[#0B1215] p-7 text-[#F7F6F2] shadow-[0_24px_60px_-24px_rgba(5,150,105,0.35)] sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-[#F7F6F2]">Civy Pro</h3>
        <span className="civy-fin-tab bg-[#059669] px-3.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F7F6F2]">
          Most Popular
        </span>
      </div>
      <p className="mt-1.5 min-h-10 text-sm text-[#E5E3DB]">
        Multiple tailored CVs, AI job matching, version history, and full layout freedom.
      </p>
      <div className="my-6 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-4xl font-extrabold text-[#34D399]">${activePricing.price}</span>
        <span className="text-sm text-[#E5E3DB]">{activePricing.label}</span>
      </div>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mb-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
      >
        <span>Start with Pro</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </StudioTransitionLink>
      <ul className="space-y-3 text-sm text-[#E5E3DB]">
        {PRO_FEATURES.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-[#34D399]" aria-hidden="true" />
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
      className="civy-reveal mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38474E]">
          <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
          <span>05 / Transparent Pricing</span>
        </div>
        <h2
          className="text-3xl font-extrabold tracking-[-0.03em] text-[#0B1215] sm:text-4xl lg:text-[2.75rem]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Start free. Upgrade only when{" "}
          <span className="text-[#059669]">you need scale.</span>
        </h2>
        <p className="mt-3 text-base text-[#38474E]">
          Create and export a complete resume at zero cost, or unlock tailored versions, analytics, and AI tools on Pro.
        </p>

        <div
          className="mt-7 inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-[#E5E3DB] bg-white p-1"
          role="group"
          aria-label="Billing interval"
        >
          {BILLING_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => { setTier(option.id); }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tier === option.id
                  ? "bg-[#0B1215] text-[#F7F6F2]"
                  : "text-[#38474E] hover:text-[#0B1215]"
              }`}
            >
              <span>{option.label}</span>
              {option.badge ? (
                <span className="rounded bg-[#059669] px-1.5 py-0.5 text-[10px] font-bold text-[#F7F6F2]">
                  {option.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <StarterPlanCard />
        <ProPlanCard activePricing={activePricing} />
      </div>

      <p className="mt-6 text-center font-mono text-xs text-[#38474E]">
        Cancel in one click anytime · Open-source core · Export your data anytime
      </p>
    </section>
  );
}
