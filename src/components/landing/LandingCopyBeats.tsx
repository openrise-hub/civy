"use client";

import type React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";

const LivePreviewSpecimen = dynamic(
  () => import("./LivePreviewSpecimen").then((mod) => mod.LivePreviewSpecimen),
  { ssr: false },
);

const WorkflowShowcase = dynamic(
  () => import("./WorkflowShowcase").then((mod) => mod.WorkflowShowcase),
  { ssr: false },
);

interface LocalePreviewItem {
  code: string;
  label: string;
  sectionLabel: string;
  sampleRole: string;
  slug: string;
  dir: "ltr" | "rtl";
}

const LOCALE_PREVIEWS: readonly LocalePreviewItem[] = [
  { code: "en", label: "English", sectionLabel: "Experience", sampleRole: "Principal Product Architect", slug: "clara-en", dir: "ltr" },
  { code: "es", label: "Español", sectionLabel: "Experiencia", sampleRole: "Arquitecta Principal de Producto", slug: "clara-es", dir: "ltr" },
  { code: "fr", label: "Français", sectionLabel: "Expérience", sampleRole: "Directrice Produit Senior", slug: "clara-fr", dir: "ltr" },
  { code: "de", label: "Deutsch", sectionLabel: "Berufserfahrung", sampleRole: "Leitende Produktarchitektin", slug: "clara-de", dir: "ltr" },
  { code: "pt", label: "Português", sectionLabel: "Experiência", sampleRole: "Arquiteta Principal de Produto", slug: "clara-pt", dir: "ltr" },
  { code: "it", label: "Italiano", sectionLabel: "Esperienza", sampleRole: "Direttrice Prodotto Senior", slug: "clara-it", dir: "ltr" },
  { code: "ja", label: "日本語", sectionLabel: "職務経歴", sampleRole: "プリンシパルプロダクトデザイナー", slug: "clara-ja", dir: "ltr" },
  { code: "zh", label: "中文", sectionLabel: "工作经历", sampleRole: "首席产品架构师", slug: "clara-zh", dir: "ltr" },
  { code: "ar", label: "العربية", sectionLabel: "الخبرة المهنية", sampleRole: "مهندسة منتجات رئيسية", slug: "clara-ar", dir: "rtl" },
];

interface LandingCopyBeatsProps {
  activeBeat: number;
  deferredReady: boolean;
  onBeatRef: (index: number, el: HTMLDivElement | null) => void;
  onFooterRef: (el: HTMLElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function LocaleInteractivePreview({ active }: { active: boolean }): React.JSX.Element {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get("screenshot") === "1" ||
      params.get("reducedMotion") === "1" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    if (!autoCycle || !active) return;
    const id = window.setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % LOCALE_PREVIEWS.length);
    }, 3000);
    return () => {
      window.clearInterval(id);
    };
  }, [active, autoCycle]);

  const activeLocale = LOCALE_PREVIEWS[selectedIdx] ?? LOCALE_PREVIEWS[0];

  return (
    <div className="space-y-3">
      <div className="civy-locale-strip" role="group" aria-label="Supported resume languages">
        {LOCALE_PREVIEWS.map((item, idx) => (
          <button
            key={item.code}
            type="button"
            className="civy-locale-chip"
            data-active={idx === selectedIdx}
            onClick={() => {
              setAutoCycle(false);
              setSelectedIdx(idx);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {activeLocale ? (
        <div className="civy-locale-card" dir={activeLocale.dir}>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669]">
            {activeLocale.sectionLabel}
          </p>
          <p className="civy-locale-sample mt-1">{activeLocale.sampleRole}</p>
          <p className="text-xs text-[#E5E3DB] mt-1.5 font-mono tabular-nums">civy.live/p/{activeLocale.slug}</p>
        </div>
      ) : null}
    </div>
  );
}

interface FinaleFooterProps {
  onFooterRef: (el: HTMLElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function FinaleFooter({
  onFooterRef,
  onOpenPricing,
  onOpenFaq,
}: FinaleFooterProps): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <footer
      ref={onFooterRef}
      className="civy-finale-footer"
      data-interactive="false"
      style={{ opacity: 0, visibility: "hidden" }}
    >
      <span>{t("footerCopyright")}</span>
      <div className="civy-finale-footer-links">
        <button type="button" className="civy-footer-link" onClick={onOpenPricing}>
          {t("navPricing")}
        </button>
        <button type="button" className="civy-footer-link" onClick={onOpenFaq}>
          {t("navFaq")}
        </button>
        <a href="mailto:hello@civy.live" className="civy-footer-link">
          {t("footerContactEmail")}
        </a>
        <Link href="/privacy" className="civy-footer-link">
          Privacy
        </Link>
        <Link href="/terms" className="civy-footer-link">
          Terms
        </Link>
        <Link href="/refunds" className="civy-footer-link">
          Refunds
        </Link>
        <StudioTransitionLink href="/login" className="civy-footer-link">
          {t("navLogIn")}
        </StudioTransitionLink>
      </div>
    </footer>
  );
}

interface MiddleBeatsProps {
  activeBeat: number;
  deferredReady: boolean;
  bindBeat: (index: number) => (el: HTMLDivElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function SplitBeatSection({
  beatIndex,
  ariaLabel,
  headline,
  body,
  ctaLabel,
  secondaryLabel,
  onSecondary,
  bindBeat,
  children,
}: {
  beatIndex: number;
  ariaLabel: string;
  headline: string;
  body: string;
  ctaLabel: string;
  secondaryLabel: string;
  onSecondary: () => void;
  bindBeat: (index: number) => (el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section
      ref={bindBeat(beatIndex)}
      className="civy-beat civy-beat-split"
      data-beat={String(beatIndex)}
      data-interactive="false"
      style={{ opacity: 0, visibility: "hidden" }}
      aria-label={ariaLabel}
    >
      <div className="civy-split-copy">
        <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
        <h2 className="civy-beat-headline">{headline}</h2>
        <p className="civy-beat-body">{body}</p>
        <div className="civy-beat-actions">
          <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
            <span>{ctaLabel}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </StudioTransitionLink>
          <button type="button" className="civy-btn-outline" onClick={onSecondary}>
            {secondaryLabel}
          </button>
        </div>
      </div>
      <div className="civy-split-stage">{children}</div>
    </section>
  );
}

function MiddleBeats({
  activeBeat,
  deferredReady,
  bindBeat,
  onOpenPricing,
  onOpenFaq,
}: MiddleBeatsProps): React.JSX.Element {
  const t = useTranslations("landing");
  const mountShowcases = deferredReady || activeBeat === 1 || activeBeat === 3;
  return (
    <>
      <SplitBeatSection
        beatIndex={1}
        ariaLabel="Live precision"
        headline={t("featurePreviewTitle")}
        body={`${t("featurePreviewDesc")} ${t("featureBlocksDesc")}`}
        ctaLabel={t("heroCta")}
        secondaryLabel={t("navPricing")}
        onSecondary={onOpenPricing}
        bindBeat={bindBeat}
      >
        {mountShowcases ? <LivePreviewSpecimen active={activeBeat === 1} /> : null}
      </SplitBeatSection>

      <section
        ref={bindBeat(2)}
        className="civy-beat civy-beat-right"
        data-beat="2"
        data-interactive="false"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="Global multilingual reach"
      >
        <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
        <h2 className="civy-beat-headline">{t("featureLanguagesTitle")}</h2>
        <p className="civy-beat-body">
          {t("featureLanguagesDesc")} {t("featureShareDesc")}
        </p>
        <LocaleInteractivePreview active={activeBeat === 2} />
        <div className="civy-beat-actions">
          <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
            <span>{t("heroCta")}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </StudioTransitionLink>
          <button type="button" className="civy-btn-outline" onClick={onOpenPricing}>
            {t("navPricing")}
          </button>
        </div>
      </section>

      <SplitBeatSection
        beatIndex={3}
        ariaLabel="ATS clarity and version history"
        headline={t("howHeading")}
        body={`${t("howStep3Desc")} ${t("featureHistoryDesc")}`}
        ctaLabel={t("heroCta")}
        secondaryLabel={t("navFaq")}
        onSecondary={onOpenFaq}
        bindBeat={bindBeat}
      >
        {mountShowcases ? <WorkflowShowcase active={activeBeat === 3} /> : null}
      </SplitBeatSection>
    </>
  );
}

export function LandingCopyBeats({
  activeBeat,
  deferredReady,
  onBeatRef,
  onFooterRef,
  onOpenPricing,
  onOpenFaq,
}: LandingCopyBeatsProps): React.JSX.Element {
  const t = useTranslations("landing");
  const bindBeat = (index: number) => (el: HTMLDivElement | null) => {
    onBeatRef(index, el);
  };

  return (
    <>
      <div className="civy-beat-layer">
        <section
          ref={bindBeat(0)}
          className="civy-beat civy-beat-cover"
          data-beat="0"
          data-interactive="true"
          aria-label="Introduction"
        >
          <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
          <h1 className="civy-beat-headline">
            {t("heroTitle")} {t("heroTitleLine2")}
            {t("heroTitleBreak")}
          </h1>
          <p className="civy-beat-body">{t("heroSubtitle")}</p>
          <div className="civy-beat-actions">
            <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
              <span>{t("heroCta")}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </StudioTransitionLink>
            <button type="button" className="civy-btn-outline" onClick={onOpenPricing}>
              {t("navPricing")}
            </button>
            <StudioTransitionLink href="/login" className="civy-btn-ghost">
              {t("navLogIn")}
            </StudioTransitionLink>
          </div>
        </section>

        <MiddleBeats
          activeBeat={activeBeat}
          deferredReady={deferredReady}
          bindBeat={bindBeat}
          onOpenPricing={onOpenPricing}
          onOpenFaq={onOpenFaq}
        />

        <section
          ref={bindBeat(4)}
          className="civy-beat civy-beat-finale"
          data-beat="4"
          data-interactive="false"
          style={{ opacity: 0, visibility: "hidden" }}
          aria-label="Get started"
        >
          <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mx-auto mb-5" aria-hidden="true" />
          <h2 className="civy-beat-headline">{t("footerCtaTitle")}</h2>
          <p className="civy-beat-body">{t("footerCtaDesc")}</p>
          <div className="civy-beat-actions">
            <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
              <span>{t("footerCtaButton")}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </StudioTransitionLink>
            <button type="button" className="civy-btn-outline" onClick={onOpenPricing}>
              {t("navPricing")}
            </button>
            <button type="button" className="civy-btn-outline" onClick={onOpenFaq}>
              {t("navFaq")}
            </button>
          </div>
        </section>
      </div>

      <FinaleFooter
        onFooterRef={onFooterRef}
        onOpenPricing={onOpenPricing}
        onOpenFaq={onOpenFaq}
      />
    </>
  );
}
