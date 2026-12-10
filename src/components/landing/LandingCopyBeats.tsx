"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { LivePreviewSpecimen } from "./LivePreviewSpecimen";
import { WorkflowShowcase } from "./WorkflowShowcase";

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
  onBeatRef: (index: number, el: HTMLDivElement | null) => void;
  onFooterRef: (el: HTMLElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function LocaleInteractivePreview(): React.JSX.Element {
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
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % LOCALE_PREVIEWS.length);
    }, 3000);
    return () => {
      window.clearInterval(id);
    };
  }, [autoCycle]);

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
        <StudioTransitionLink href="/login" className="civy-footer-link">
          {t("navLogIn")}
        </StudioTransitionLink>
      </div>
    </footer>
  );
}

interface MiddleBeatsProps {
  bindBeat: (index: number) => (el: HTMLDivElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function MiddleBeats({ bindBeat, onOpenPricing, onOpenFaq }: MiddleBeatsProps): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <>
      <section
        ref={bindBeat(1)}
        className="civy-beat civy-beat-split"
        data-beat="1"
        data-interactive="false"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="Live precision"
      >
        <div className="civy-split-copy">
          <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
          <h2 className="civy-beat-headline">{t("featurePreviewTitle")}</h2>
          <p className="civy-beat-body">
            {t("featurePreviewDesc")} {t("featureBlocksDesc")}
          </p>
          <div className="civy-beat-actions">
            <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
              <span>{t("heroCta")}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </StudioTransitionLink>
            <button type="button" className="civy-btn-outline" onClick={onOpenPricing}>
              {t("navPricing")}
            </button>
          </div>
        </div>
        <div className="civy-split-stage">
          <LivePreviewSpecimen />
        </div>
      </section>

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
        <LocaleInteractivePreview />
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

      <section
        ref={bindBeat(3)}
        className="civy-beat civy-beat-split"
        data-beat="3"
        data-interactive="false"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="ATS clarity and version history"
      >
        <div className="civy-split-copy">
          <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab mb-4" aria-hidden="true" />
          <h2 className="civy-beat-headline">{t("howHeading")}</h2>
          <p className="civy-beat-body">
            {t("howStep3Desc")} {t("featureHistoryDesc")}
          </p>
          <div className="civy-beat-actions">
            <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
              <span>{t("heroCta")}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </StudioTransitionLink>
            <button type="button" className="civy-btn-outline" onClick={onOpenFaq}>
              {t("navFaq")}
            </button>
          </div>
        </div>
        <div className="civy-split-stage">
          <WorkflowShowcase />
        </div>
      </section>
    </>
  );
}

export function LandingCopyBeats({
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

        <MiddleBeats bindBeat={bindBeat} onOpenPricing={onOpenPricing} onOpenFaq={onOpenFaq} />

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
