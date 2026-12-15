"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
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

const FAQ_DEFS = [
  { id: "free", key: "free", href: "#workbench" },
  { id: "ats", key: "ats", href: "#templates" },
  { id: "switch", key: "switch", href: "#templates" },
  { id: "live-link", key: "liveLink", href: "#capabilities" },
  { id: "cancel", key: "cancel", href: "#pricing" },
] as const;

function FaqReadingStage(): React.JSX.Element {
  const t = useTranslations("landing.faq");
  const [activeId, setActiveId] = useState<string>(FAQ_DEFS[0].id);
  const items: FaqItem[] = FAQ_DEFS.map((def) => ({
    id: def.id,
    question: t(`${def.key}Q`),
    answer: t(`${def.key}A`),
    actionHref: def.href,
    actionLabel: t(`${def.key}Action`),
  }));
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];
  if (!activeItem) return <div />;

  return (
    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-10">
      <div className="flex flex-col justify-between gap-2 lg:col-span-5" role="tablist" aria-label={t("tablistAria")}>
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setActiveId(item.id); }}
              className={`civy-press flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-start text-sm font-semibold transition-colors duration-150 sm:text-base ${
                active
                  ? "bg-[#0B1215] text-[#F7F6F2]"
                  : "bg-[#F7F6F2] text-[#38474E] hover:bg-[#EDEAE1] hover:text-[#0B1215]"
              }`}
            >
              <span>{item.question}</span>
              <ArrowRight
                className={`size-4 shrink-0 transition-transform duration-150 rtl:rotate-180 ${
                  active ? "translate-x-0 text-[#059669]" : "-translate-x-1 rtl:translate-x-1 opacity-40"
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
  const t = useTranslations("landing.closing");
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
          {t("heading")}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#E5E3DB]">
          {t("subtitle")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
          <StudioTransitionLink
            href="/dashboard"
            className="civy-press inline-flex items-center gap-2 rounded-xl bg-[#059669] px-7 py-3.5 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#047857]"
          >
            <span>{t("ctaPrimary")}</span>
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/login"
            className="text-sm font-medium text-[#F7F6F2]/90 underline-offset-4 hover:text-[#F7F6F2] hover:underline"
          >
            {t("ctaSecondary")}
          </StudioTransitionLink>
        </div>
      </div>
    </section>
  );
}

function LandingFooter(): React.JSX.Element {
  const tFooter = useTranslations("landing.footer");
  const tNav = useTranslations("landing.nav");

  return (
    <footer className="overflow-x-clip border-t border-[#1E2C33] bg-[#0B1215] pt-12 pb-0 text-[#96A7AF]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#96A7AF]">
              {tFooter("tagline")}
            </p>
            <div className="mt-4">
              <LandingLocalePicker tone="ink" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="font-semibold text-[#F7F6F2]">{tFooter("product")}</h3>
              <ul className="mt-3 space-y-2">
                <li><a href="#workbench" className="hover:text-[#F7F6F2]">{tNav("workbench")}</a></li>
                <li><a href="#templates" className="hover:text-[#F7F6F2]">{tNav("templates")}</a></li>
                <li><a href="#capabilities" className="hover:text-[#F7F6F2]">{tNav("features")}</a></li>
                <li><a href="#pricing" className="hover:text-[#F7F6F2]">{tNav("pricing")}</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#F7F6F2]">{tFooter("legal")}</h3>
              <ul className="mt-3 space-y-2">
                <li><Link href="/legal" className="hover:text-[#F7F6F2]">{tFooter("legalNotice")}</Link></li>
                <li><Link href="/privacy" className="hover:text-[#F7F6F2]">{tFooter("privacyPolicy")}</Link></li>
                <li><Link href="/terms" className="hover:text-[#F7F6F2]">{tFooter("termsOfService")}</Link></li>
                <li><Link href="/refunds" className="hover:text-[#F7F6F2]">{tFooter("refundPolicy")}</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#F7F6F2]">{tFooter("contact")}</h3>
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
                <li><a href="#faq" className="hover:text-[#F7F6F2]">{tFooter("faqLink")}</a></li>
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
  const t = useTranslations("landing.faq");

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
              {t("heading")}
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#38474E]">
              {t("subtitle")}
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
