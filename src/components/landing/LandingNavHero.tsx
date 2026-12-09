"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  ArrowUpRight,
  Globe,
  LayoutGrid,
  Menu,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "#features", key: "navFeatures" },
  { href: "#how-it-works", key: "navHowItWorks" },
  { href: "#pricing", key: "navPricing" },
  { href: "#faq", key: "navFaq" },
] as const;

function HeroBrowserMockup({ typingTitle }: { typingTitle: string }): React.JSX.Element {
  return (
    <div className="relative mx-auto max-w-4xl bg-white rounded-3xl shadow-2xl border border-gray-100 p-2 sm:p-4 flex flex-col md:flex-row gap-4 h-[500px] overflow-hidden">
      <div className="flex-1 bg-gray-50 rounded-2xl p-6 flex flex-col gap-4 border border-gray-100 overflow-hidden">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-3 h-3 rounded-full bg-red-400" />
          <div className="w-3 h-3 rounded-full bg-yellow-400" />
          <div className="w-3 h-3 rounded-full bg-green-400" />
        </div>
        <div className="space-y-4">
          <div className="h-4 w-24 bg-gray-200 rounded" />
          <div className="h-10 w-full bg-white border border-gray-200 rounded-lg flex items-center px-4">
            <span className="typing-animation text-sm text-gray-800 font-medium">
              {typingTitle}
              <span className="blink-caret text-[var(--landing-brand)] font-bold text-base">|</span>
            </span>
          </div>
          <div className="h-4 w-32 bg-gray-200 rounded mt-4" />
          <div className="h-24 w-full bg-white border border-gray-200 rounded-lg p-4">
            <div className="h-2 w-3/4 bg-gray-100 rounded mb-2" />
            <div className="h-2 w-full bg-gray-100 rounded mb-2" />
            <div className="h-2 w-5/6 bg-gray-100 rounded" />
          </div>
        </div>
      </div>

      <div className="flex-1 bg-[var(--landing-brand)] rounded-2xl p-6 text-white relative overflow-hidden shadow-inner">
        <div className="absolute top-4 right-4 bg-[var(--landing-accent)] text-[var(--landing-brand)] text-xs font-bold px-2 py-1 rounded-md">
          Live Preview
        </div>
        <div className="w-full h-full bg-white/5 rounded-xl border border-white/10 p-6 flex flex-col gap-4">
          <div>
            <h3 className="text-2xl font-bold text-white mb-1">Alex Morgan</h3>
            <p className="typing-animation text-[var(--landing-accent)] font-medium text-sm">
              {typingTitle}
              <span className="opacity-0 font-bold text-base">|</span>
            </p>
          </div>
          <div className="h-px w-full bg-white/20 my-2" />
          <div className="space-y-3">
            <div className="h-2 w-full bg-white/20 rounded" />
            <div className="h-2 w-5/6 bg-white/20 rounded" />
            <div className="h-2 w-4/6 bg-white/20 rounded" />
          </div>
          <div className="mt-4">
            <div className="text-xs text-white/50 font-bold tracking-wider uppercase mb-2">
              Experience
            </div>
            <div className="h-3 w-1/2 bg-white/30 rounded mb-2" />
            <div className="h-2 w-full bg-white/10 rounded mb-1" />
            <div className="h-2 w-3/4 bg-white/10 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroStatsStrip(): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <div className="max-w-6xl mx-auto px-6 relative z-20 -mb-16">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--landing-accent)] flex items-center justify-center text-[var(--landing-brand)]">
            <LayoutGrid size={24} />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-[var(--landing-brand)]">{t("statsResumes")}</h4>
            <p className="text-sm font-medium text-[var(--landing-muted)]">{t("statsResumesDesc")}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--landing-brand)] flex items-center justify-center text-white">
            <Globe size={24} />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-[var(--landing-brand)]">9+ {t("statsLanguages")}</h4>
            <p className="text-sm font-medium text-[var(--landing-muted)]">{t("statsLanguagesDesc")}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center text-yellow-600">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-[var(--landing-brand)]">{t("statsAts")}</h4>
            <p className="text-sm font-medium text-[var(--landing-muted)]">{t("statsAtsDesc")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function LandingNavbar(): React.JSX.Element {
  const t = useTranslations("landing");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      <nav className="fixed top-0 w-full z-50 bg-[var(--landing-bg)]/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo-text.svg" alt="Civy" className="h-8 w-auto" />
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--landing-muted)]">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[var(--landing-brand)] transition-colors">
                {t(item.key)}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-4">
            <Link href="/dashboard" className="text-sm font-semibold text-[var(--landing-brand)] hover:text-[var(--landing-muted)] transition-colors">
              {t("navLogIn")}
            </Link>
            <Link
              href="/login?tab=signup&next=/dashboard"
              className="bg-[var(--landing-brand)] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[var(--landing-brand-hover)] transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center"
            >
              {t("navSignUp")}
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden p-2 text-[var(--landing-brand)]"
            onClick={() => {
              setIsMobileMenuOpen((prev) => !prev);
            }}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-40 bg-white pt-24 px-6 md:hidden">
          <div className="flex flex-col gap-6 text-lg font-medium">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                }}
              >
                {t(item.key)}
              </a>
            ))}
            <div className="h-px w-full bg-gray-100 my-4" />
            <Link href="/dashboard" className="w-full text-center py-3 rounded-xl border-2 border-[var(--landing-brand)] text-[var(--landing-brand)] font-bold block whitespace-nowrap">
              {t("navLogIn")}
            </Link>
            <Link href="/login?tab=signup&next=/dashboard" className="w-full text-center py-3 rounded-xl bg-[var(--landing-brand)] text-white font-bold block whitespace-nowrap">
              {t("navSignUp")}
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function LandingNavHero(): React.JSX.Element {
  const t = useTranslations("landing");

  return (
    <>
      <LandingNavbar />

      <section className="pt-40 pb-20 px-6 relative overflow-hidden">
        <div className="absolute top-20 left-10 w-64 h-64 bg-[var(--landing-accent)]/20 rounded-full" />
        <div className="absolute top-40 right-10 w-64 h-64 bg-yellow-200/20 rounded-full" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm mb-8">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <span className="text-sm font-semibold">{t("heroBadge")}</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-[var(--landing-brand)] tracking-tight mb-6 leading-tight">
            <span className="md:block">{t("heroTitle")}</span>{" "}
            {t("heroTitleLine2")}
            <span className="text-[var(--landing-emphasis)] italic">{t("heroTitleBreak")}</span>
          </h1>

          <p className="text-lg md:text-xl text-[var(--landing-muted)] max-w-2xl mx-auto mb-10 leading-relaxed">
            {t("heroSubtitle")}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-8 py-4 bg-[var(--landing-brand)] text-white rounded-full font-bold hover:bg-[var(--landing-brand-hover)] transition-all transform hover:-translate-y-1 shadow-lg flex items-center justify-center gap-2 group"
            >
              {t("heroCta")}
              <ArrowUpRight className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </Link>
            <a
              href="#how-it-works"
              className="w-full sm:w-auto px-8 py-4 bg-white text-[var(--landing-brand)] border-2 border-gray-200 rounded-full font-bold hover:border-[var(--landing-brand)] transition-all flex items-center justify-center gap-2"
            >
              {t("heroViewTemplates")}
            </a>
          </div>

          <HeroBrowserMockup typingTitle={t("heroTypingTitle")} />
        </div>
      </section>

      <HeroStatsStrip />
    </>
  );
}
