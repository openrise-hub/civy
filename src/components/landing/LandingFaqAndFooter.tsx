"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { layerSrc, layerSrcSet } from "./layer-src";
import { BackToTopLink, FooterBottomRow } from "./LandingFooterWordmark";
import { LandingLocalePicker } from "./LandingNav";
import { useParallaxTrack } from "./useParallaxScene";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  actionHref: string;
  actionLabel: string;
}

const DEFAULT_FAQ: FaqItem = {
  id: "free",
  question: "Is Civy really free to start?",
  answer:
    "Yes. You can create, share, and download an ATS-readable resume for free with zero watermarks or expiry. Upgrade to Pro only if you want tailored multi-resume folders, AI refinement, or version history.",
  actionHref: "#workbench",
  actionLabel: "Try the workbench above",
};

const FAQ_ITEMS: readonly FaqItem[] = [
  DEFAULT_FAQ,
  {
    id: "ats",
    question: "Will Applicant Tracking Systems read my exported PDF cleanly?",
    answer:
      "Yes. Every template exports real selectable vector text in deterministic reading order rather than flattened images or tangled text boxes, so parsers extract headings, dates, and bullets reliably.",
    actionHref: "#templates",
    actionLabel: "Inspect real print sheets",
  },
  {
    id: "switch",
    question: "Can I switch templates without rewriting anything?",
    answer:
      "Yes. Your career history is stored as structured sections and entries independent of presentation, so changing templates updates typography and layout immediately without manual spacing fixes.",
    actionHref: "#templates",
    actionLabel: "Compare layouts live",
  },
  {
    id: "live-link",
    question: "Do shared links update automatically after I edit?",
    answer:
      "Yes. Once you publish a share link, any revision you save reflects live on your public URL so recruiters always see your current roles, metrics, and contact details.",
    actionHref: "#capabilities",
    actionLabel: "Test live URL sync",
  },
  {
    id: "cancel",
    question: "Can I cancel a Pro subscription anytime?",
    answer:
      "Yes. You can cancel in one click from Settings, keep Pro access through the end of your current billing period, and export your resume data anytime.",
    actionHref: "#pricing",
    actionLabel: "Review pricing plans",
  },
];

function FaqReadingStage(): React.JSX.Element {
  const [activeId, setActiveId] = useState<string>(DEFAULT_FAQ.id);
  const activeItem = FAQ_ITEMS.find((item) => item.id === activeId) ?? DEFAULT_FAQ;

  return (
    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-10">
      <div className="flex flex-col justify-between gap-2 lg:col-span-5" role="tablist" aria-label="Frequently asked questions">
        {FAQ_ITEMS.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setActiveId(item.id); }}
              className={`civy-press flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-semibold transition-colors duration-150 sm:text-base ${
                active
                  ? "bg-[#0B1215] text-[#F7F6F2]"
                  : "bg-[#F7F6F2] text-[#38474E] hover:bg-[#EDEAE1] hover:text-[#0B1215]"
              }`}
            >
              <span>{item.question}</span>
              <ArrowRight
                className={`size-4 shrink-0 transition-transform duration-150 ${
                  active ? "translate-x-0 text-[#059669]" : "-translate-x-1 opacity-40"
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div className="flex h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E3DB] bg-[#F7F6F2] p-6 sm:h-[320px] sm:p-9 lg:col-span-7 lg:h-full lg:min-h-[340px]">
        <div key={activeItem.id} className="civy-price-pop space-y-4">
          <h3
            className="text-xl font-extrabold tracking-[-0.025em] text-[#0B1215] sm:text-2xl"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            {activeItem.question}
          </h3>
          <p className="text-base leading-relaxed text-[#38474E]">{activeItem.answer}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DB] pt-4 text-sm">
          <a href={activeItem.actionHref} className="font-semibold text-[#059669] hover:text-[#047857]">
            {activeItem.actionLabel}
          </a>
          <a href="mailto:hello@civy.live" className="text-[#38474E] hover:text-[#0B1215] hover:underline">
            hello@civy.live
          </a>
        </div>
      </div>
    </div>
  );
}

function ClosingTerraceBand(): React.JSX.Element {
  const { containerRef, mediaRef } = useParallaxTrack<HTMLDivElement, HTMLImageElement>(24, 1.06);

  return (
    <section className="relative overflow-hidden bg-[#0B1215] py-28 text-[#F7F6F2] md:py-36">
      <div ref={containerRef} className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          ref={mediaRef}
          src={layerSrc("s5-scene.webp")}
          srcSet={layerSrcSet("s5-scene.webp")}
          sizes="100vw"
          alt=""
          loading="eager"
          className="h-full w-full object-cover object-center"
        />
        <div className="civy-terrace-scrim absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#F7F6F2] sm:text-5xl lg:text-[3.5rem]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Your next chapter deserves better typesetting.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#E5E3DB]">
          Open the workbench, choose a layout built for your field, and publish your link and PDF in minutes.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
          <StudioTransitionLink
            href="/dashboard"
            className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#059669] px-7 py-3.5 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
          >
            <span>Create your resume free</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/login"
            className="text-sm font-medium text-[#F7F6F2]/90 underline-offset-4 hover:text-[#F7F6F2] hover:underline"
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
    <footer className="overflow-x-clip border-t border-[#1E2C33] bg-[#0B1215] pt-12 pb-0 text-[#96A7AF]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#96A7AF]">
              Structured resume publishing for live web profiles and clean, ATS-readable PDFs.
            </p>
            <div className="mt-4">
              <LandingLocalePicker tone="ink" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="font-semibold text-[#F7F6F2]">Product</h3>
              <ul className="mt-3 space-y-2">
                <li><a href="#workbench" className="hover:text-[#F7F6F2]">Workbench</a></li>
                <li><a href="#templates" className="hover:text-[#F7F6F2]">Templates</a></li>
                <li><a href="#capabilities" className="hover:text-[#F7F6F2]">Features</a></li>
                <li><a href="#pricing" className="hover:text-[#F7F6F2]">Pricing</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#F7F6F2]">Legal</h3>
              <ul className="mt-3 space-y-2">
                <li><Link href="/legal" className="hover:text-[#F7F6F2]">Legal Notice</Link></li>
                <li><Link href="/privacy" className="hover:text-[#F7F6F2]">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-[#F7F6F2]">Terms of Service</Link></li>
                <li><Link href="/refunds" className="hover:text-[#F7F6F2]">Refund Policy</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#F7F6F2]">Contact</h3>
              <ul className="mt-3 space-y-2">
                <li>
                  <a href="mailto:hello@civy.live" className="text-[#F7F6F2] hover:underline">
                    hello@civy.live
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/company/civy-live/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#F7F6F2]"
                  >
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/openrise-hub/civy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#F7F6F2]"
                  >
                    GitHub
                  </a>
                </li>
                <li><a href="#faq" className="hover:text-[#F7F6F2]">FAQ</a></li>
                <li><BackToTopLink /></li>
              </ul>
            </div>
          </div>
        </div>

        <FooterBottomRow />
      </div>
    </footer>
  );
}

export function LandingFaqAndFooter(): React.JSX.Element {
  return (
    <>
      <section
        id="faq"
        data-nav-surface="light"
        className="border-t border-[#E5E3DB] bg-white py-12 md:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
              style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
            >
              Common questions.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#38474E]">
              Select any question below to read the details before you start.
            </p>
          </div>

          <FaqReadingStage />
        </div>
      </section>

      <ClosingTerraceBand />
      <LandingFooter />
    </>
  );
}
