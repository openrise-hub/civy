"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { layerSrc, layerSrcSet } from "./layer-src";
import { LandingLocalePicker } from "./LandingNav";

const FAQ_ITEMS = [
  {
    id: "free",
    question: "Is Civy really free to start?",
    answer:
      "Yes. You can create, share, and download an ATS-readable resume for free with zero watermarks or expiry. Upgrade to Pro only if you want tailored multi-resume folders, AI refinement, or version history.",
  },
  {
    id: "ats",
    question: "Will Applicant Tracking Systems read my exported PDF cleanly?",
    answer:
      "Yes. Every template exports real selectable vector text in deterministic reading order rather than flattened images or tangled text boxes, so parsers extract headings, dates, and bullets reliably.",
  },
  {
    id: "switch",
    question: "Can I switch templates without rewriting anything?",
    answer:
      "Yes. Your career history is stored as structured sections and entries independent of presentation, so changing templates updates typography and layout immediately without manual spacing fixes.",
  },
  {
    id: "live-link",
    question: "Do shared links update automatically after I edit?",
    answer:
      "Yes. Once you publish a share link, any revision you save reflects live on your public URL so recruiters always see your current roles, metrics, and contact details.",
  },
  {
    id: "cancel",
    question: "Can I cancel a Pro subscription anytime?",
    answer:
      "Yes. You can cancel in one click from Settings, keep Pro access through the end of your current billing period, and export your resume data anytime.",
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
    <div className="t-acc border-b border-[#E5E3DB]" data-open={isOpen}>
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
          <p className="pb-5 text-base leading-relaxed text-[#38474E]">{item.answer}</p>
        </div>
      </div>
    </div>
  );
}

function ClosingTerraceBand(): React.JSX.Element {
  return (
    <section className="relative overflow-hidden bg-[#0B1215] py-28 text-[#F7F6F2] md:py-36">
      <img
        src={layerSrc("s5-scene.webp")}
        srcSet={layerSrcSet("s5-scene.webp")}
        sizes="100vw"
        alt=""
        aria-hidden="true"
        loading="eager"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="civy-terrace-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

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
    <footer className="border-t border-[#1E2C33] bg-[#0B1215] py-12 text-[#96A7AF]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
                <li><a href="#faq" className="hover:text-[#F7F6F2]">FAQ</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#1E2C33] pt-6 text-sm">
          <span>2026 Civy. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}

export function LandingFaqAndFooter(): React.JSX.Element {
  const [openId, setOpenId] = useState<string>("free");

  return (
    <>
      <section id="faq" className="border-t border-[#E5E3DB] bg-white py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <div className="lg:col-span-4">
            <h2
              className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
              style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
            >
              Common questions.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#38474E]">
              Everything you need to know before publishing. Reach us anytime at{" "}
              <a href="mailto:hello@civy.live" className="font-semibold text-[#0B1215] underline underline-offset-4">
                hello@civy.live
              </a>
              .
            </p>
          </div>

          <div className="border-t border-[#E5E3DB] lg:col-span-8">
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

      <ClosingTerraceBand />
      <LandingFooter />
    </>
  );
}
