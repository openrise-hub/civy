"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";

interface LocalePreviewItem {
  code: string;
  label: string;
  sampleRole: string;
  dir: "ltr" | "rtl";
}

const LOCALE_PREVIEWS: readonly LocalePreviewItem[] = [
  { code: "en", label: "English", sampleRole: "Principal Product Architect", dir: "ltr" },
  { code: "es", label: "Español", sampleRole: "Arquitecta Principal de Producto", dir: "ltr" },
  { code: "fr", label: "Français", sampleRole: "Directrice Produit Senior", dir: "ltr" },
  { code: "de", label: "Deutsch", sampleRole: "Leitende Produktarchitektin", dir: "ltr" },
  { code: "pt", label: "Português", sampleRole: "Arquiteta Principal de Produto", dir: "ltr" },
  { code: "it", label: "Italiano", sampleRole: "Direttrice Prodotto Senior", dir: "ltr" },
  { code: "ja", label: "日本語", sampleRole: "プリンシパルプロダクトデザイナー", dir: "ltr" },
  { code: "zh", label: "中文", sampleRole: "首席产品架构师", dir: "ltr" },
  { code: "ar", label: "العربية", sampleRole: "مهندسة منتجات رئيسية", dir: "rtl" },
];

interface LandingCopyBeatsProps {
  onBeatRef: (index: number, el: HTMLDivElement | null) => void;
  onFooterRef: (el: HTMLElement | null) => void;
  onOpenPricing: () => void;
  onOpenFaq: () => void;
}

function LocaleInteractivePreview(): React.JSX.Element {
  const [selectedCode, setSelectedCode] = useState("en");
  const activeLocale =
    LOCALE_PREVIEWS.find((item) => item.code === selectedCode) ?? LOCALE_PREVIEWS[0];

  return (
    <div>
      <div className="civy-locale-strip" role="group" aria-label="Supported resume languages">
        {LOCALE_PREVIEWS.map((item) => (
          <button
            key={item.code}
            type="button"
            className="civy-locale-chip"
            data-active={item.code === selectedCode}
            onClick={() => {
              setSelectedCode(item.code);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {activeLocale ? (
        <p className="civy-locale-sample" dir={activeLocale.dir}>
          {activeLocale.sampleRole}
        </p>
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
        <Link href="/login" className="civy-footer-link">
          {t("navLogIn")}
        </Link>
      </div>
    </footer>
  );
}

interface PrimaryBeatsProps {
  bindBeat: (index: number) => (el: HTMLDivElement | null) => void;
  onOpenFaq: () => void;
}

function PrimaryBeats({ bindBeat, onOpenFaq }: PrimaryBeatsProps): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <>
      <section
        ref={bindBeat(0)}
        className="civy-beat civy-beat-cover"
        data-beat="0"
        data-interactive="true"
        aria-label="Introduction"
      >
        <h1 className="civy-beat-headline">
          {t("heroTitle")} {t("heroTitleLine2")}
          {t("heroTitleBreak")}
        </h1>
        <p className="civy-beat-body">{t("heroSubtitle")}</p>
        <div className="civy-beat-actions">
          <Link href="/dashboard" className="civy-btn-primary">
            <span>{t("heroCta")}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
          <Link href="/login" className="civy-btn-outline">
            {t("navLogIn")}
          </Link>
        </div>
      </section>

      <section
        ref={bindBeat(1)}
        className="civy-beat civy-beat-left"
        data-beat="1"
        data-interactive="false"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="Live precision"
      >
        <h2 className="civy-beat-headline">{t("featurePreviewTitle")}</h2>
        <p className="civy-beat-body">
          {t("featurePreviewDesc")} {t("featureBlocksDesc")}
        </p>
        <div className="civy-beat-actions">
          <Link href="/dashboard" className="civy-btn-primary">
            <span>{t("heroCta")}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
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
        <h2 className="civy-beat-headline">{t("featureLanguagesTitle")}</h2>
        <p className="civy-beat-body">
          {t("featureLanguagesDesc")} {t("featureShareDesc")}
        </p>
        <LocaleInteractivePreview />
      </section>

      <section
        ref={bindBeat(3)}
        className="civy-beat civy-beat-left"
        data-beat="3"
        data-interactive="false"
        style={{ opacity: 0, visibility: "hidden" }}
        aria-label="ATS clarity and version history"
      >
        <h2 className="civy-beat-headline">{t("howHeading")}</h2>
        <p className="civy-beat-body">
          {t("featureHistoryDesc")} {t("featureTrashDesc")}
        </p>
        <div className="civy-beat-actions">
          <button type="button" className="civy-btn-outline" onClick={onOpenFaq}>
            {t("navFaq")}
          </button>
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
        <PrimaryBeats bindBeat={bindBeat} onOpenFaq={onOpenFaq} />

        <section
          ref={bindBeat(4)}
          className="civy-beat civy-beat-finale"
          data-beat="4"
          data-interactive="false"
          style={{ opacity: 0, visibility: "hidden" }}
          aria-label="Get started"
        >
          <h2 className="civy-beat-headline">{t("footerCtaTitle")}</h2>
          <p className="civy-beat-body">{t("footerCtaDesc")}</p>
          <div className="civy-beat-actions">
            <Link href="/dashboard" className="civy-btn-primary">
              <span>{t("footerCtaButton")}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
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
