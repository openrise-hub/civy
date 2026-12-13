"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { LandingLocalePicker } from "./LandingNav";

const FAQ_ITEMS = [
  {
    id: "free",
    question: "Is Civy really free to start?",
    answer:
      "Yes. You can create, customize, share, and download an ATS-clean resume for free with zero time limits or watermarks. Upgrade to Pro only if you want tailored multi-resume folders, AI optimization, or version history.",
  },
  {
    id: "ats",
    question: "Will Applicant Tracking Systems read my exported PDF cleanly?",
    answer:
      "Yes. Every template exports real selectable vector text in deterministic reading order rather than flattened images or tangled multi-layer shapes, so parsers extract headings, dates, and bullets reliably.",
  },
  {
    id: "switch",
    question: "Can I switch templates without rewriting anything?",
    answer:
      "Yes. Your career history is stored as structured sections and items, independent of layout. Switching templates updates typography, accents, and grid spacing immediately without manual reformatting.",
  },
  {
    id: "live-link",
    question: "Do shared links stay up to date after I edit?",
    answer:
      "Yes. Once you publish a share link, any revision you save reflects live on your public URL so recruiters always see your latest role, metrics, or contact details.",
  },
  {
    id: "cancel",
    question: "Can I cancel a Pro subscription anytime?",
    answer:
      "Yes. You can cancel in one click from Settings. You keep Pro access through the end of your current billing period and can export all of your resume data anytime.",
  },
] as const;

function FaqAccordionRow({
  item,
  isOpen,
  onToggle,
}: {
  item: (typeof FAQ_ITEMS)[number];
  isOpen: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  return (
    <div className="t-acc border-b border-[#E5E3DB] last:border-b-0" data-open={isOpen}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="text-base font-bold text-[#0B1215] sm:text-lg">{item.question}</span>
        <span className="t-acc-chevron shrink-0 text-[#38474E]" aria-hidden="true">
          <ChevronDown className="size-4" />
        </span>
      </button>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">
          <p className="pb-5 text-sm leading-relaxed text-[#38474E] sm:text-base">{item.answer}</p>
        </div>
      </div>
    </div>
  );
}

function ClosingCtaBand(): React.JSX.Element {
  return (
    <section className="bg-[#0B1215] py-20 text-[#F7F6F2]">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="mx-auto mb-5 h-1.5 w-14 bg-[#059669] civy-fin-tab" aria-hidden="true" />
        <h2
          className="text-3xl font-extrabold tracking-[-0.03em] text-[#F7F6F2] sm:text-5xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Ready to send a resume you are proud of?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-[#E5E3DB]">
          Open the live workbench, pick your layout, and publish your link and PDF in minutes.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <StudioTransitionLink
            href="/dashboard"
            className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#059669] px-7 py-3.5 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
          >
            <span>Create your resume free</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/login"
            className="civy-press inline-flex items-center rounded-xl border border-[#38474E] px-6 py-3.5 text-sm font-semibold text-[#F7F6F2] transition-colors hover:border-[#F7F6F2]"
          >
            Sign in
          </StudioTransitionLink>
        </div>
      </div>
    </section>
  );
}

function LandingFooter(): React.JSX.Element {
  return (
    <footer className="border-t border-[#1E2C33] bg-[#0B1215] py-12 text-[#96A7AF]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#96A7AF]">
              Structured resume publishing for live career URLs and press-grade ATS PDFs.
            </p>
            <div className="mt-4">
              <LandingLocalePicker darkSurface />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 md:col-span-7 text-sm">
            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F7F6F2]">
                Product
              </h3>
              <ul className="mt-3 space-y-2">
                <li><a href="#workbench" className="hover:text-[#F7F6F2]">Workbench</a></li>
                <li><a href="#templates" className="hover:text-[#F7F6F2]">Templates</a></li>
                <li><a href="#capabilities" className="hover:text-[#F7F6F2]">Features</a></li>
                <li><a href="#pricing" className="hover:text-[#F7F6F2]">Pricing</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F7F6F2]">
                Legal
              </h3>
              <ul className="mt-3 space-y-2">
                <li><Link href="/privacy" className="hover:text-[#F7F6F2]">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-[#F7F6F2]">Terms of Service</Link></li>
                <li><Link href="/refunds" className="hover:text-[#F7F6F2]">Refund Policy</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F7F6F2]">
                Contact
              </h3>
              <ul className="mt-3 space-y-2">
                <li>
                  <a href="mailto:hello@civy.live" className="text-[#34D399] hover:underline">
                    hello@civy.live
                  </a>
                </li>
                <li><a href="#faq" className="hover:text-[#F7F6F2]">FAQ</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#1E2C33] pt-6 text-xs">
          <span>2026 Civy. All rights reserved.</span>
          <span>Built for clarity and precision.</span>
        </div>
      </div>
    </footer>
  );
}

export function LandingFaqAndFooter(): React.JSX.Element {
  const [openId, setOpenId] = useState<string>("free");

  return (
    <>
      <section id="faq" className="border-t border-[#E5E3DB] bg-white py-20 md:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38474E]">
              <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
              <span>06 / Questions &amp; Answers</span>
            </div>
            <h2
              className="text-3xl font-extrabold tracking-[-0.03em] text-[#0B1215] sm:text-4xl"
              style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
            >
              Everything clear before you begin.
            </h2>
          </div>

          <div className="rounded-2xl border border-[#E5E3DB] bg-[#F7F6F2] px-5 sm:px-7">
            {FAQ_ITEMS.map((item) => (
              <FaqAccordionRow
                key={item.id}
                item={item}
                isOpen={openId === item.id}
                onToggle={() => { setOpenId((prev) => (prev === item.id ? "" : item.id)); }}
              />
            ))}
          </div>
        </div>
      </section>

      <ClosingCtaBand />
      <LandingFooter />
    </>
  );
}
