"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Globe, Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { getLocaleLabel, LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from "@/lib/locales";
import { useScrollProgressBar } from "./useParallaxScene";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";

const NAV_LINKS = [
  { href: "#workbench", key: "workbench" },
  { href: "#templates", key: "templates" },
  { href: "#capabilities", key: "features" },
  { href: "#pricing", key: "pricing" },
] as const;

function switchLocaleCookie(locale: Locale): void {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

export function LandingLocalePicker({
  tone = "paper",
}: {
  tone?: "paper" | "ink";
}): React.JSX.Element {
  const currentLocale = useLocale();
  const tCommon = useTranslations("common");
  const label = getLocaleLabel(currentLocale);
  const textTone =
    tone === "ink"
      ? "text-[#F7F6F2]/85 hover:text-[#F7F6F2]"
      : "text-[#38474E] hover:text-[#0B1215]";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tCommon("selectLanguage")}
        className={`civy-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${textTone}`}
      >
        <Globe className="size-4" aria-hidden="true" />
        <span className="hidden lg:inline">{label}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8}>
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            onClick={() => { switchLocaleCookie(locale); }}
          >
            {LOCALE_LABELS[locale]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNavDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}): React.JSX.Element | null {
  const t = useTranslations("landing.nav");
  if (!open) return null;

  return (
    <div className="border-t border-[#E5E3DB] bg-[#F7F6F2] px-4 pb-6 pt-3 text-[#0B1215] md:hidden">
      <div className="flex flex-col gap-1">
        {NAV_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            className="rounded-lg px-3 py-2.5 text-base font-medium text-[#0B1215] hover:bg-[#EDEAE1]"
          >
            {t(item.key)}
          </a>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E5E3DB] pt-4">
        <StudioTransitionLink
          href="/login"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-xl border border-[#0B1215] px-4 py-2.5 text-sm font-semibold text-[#0B1215]"
        >
          {t("logIn")}
        </StudioTransitionLink>
        <StudioTransitionLink
          href="/dashboard"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2]"
        >
          {t("startFree")}
        </StudioTransitionLink>
      </div>
    </div>
  );
}

type NavSurfaceMode = "top" | "dark-glass" | "light-glass";

const NAV_TONE_STYLES: Record<
  NavSurfaceMode,
  { header: string; link: string; cta: string; lightIcons: boolean }
> = {
  top: {
    header: "border-b border-transparent bg-transparent text-[#F7F6F2]",
    link: "text-[#F7F6F2]/88 hover:text-[#F7F6F2]",
    cta: "bg-[#F7F6F2] text-[#0B1215] hover:bg-[#059669] hover:text-[#F7F6F2]",
    lightIcons: false,
  },
  "dark-glass": {
    header:
      "border-b border-white/12 bg-[#0B1215]/55 backdrop-blur-xl text-[#F7F6F2] shadow-[0_10px_34px_-14px_rgba(0,0,0,0.5)]",
    link: "text-[#E5E3DB]/90 hover:text-[#F7F6F2]",
    cta: "bg-[#F7F6F2] text-[#0B1215] hover:bg-[#059669] hover:text-[#F7F6F2]",
    lightIcons: false,
  },
  "light-glass": {
    header:
      "border-b border-[#0B1215]/10 bg-[#F7F6F2]/72 backdrop-blur-xl text-[#0B1215] shadow-[0_8px_30px_-16px_rgba(11,18,21,0.16)]",
    link: "text-[#38474E] hover:text-[#0B1215]",
    cta: "bg-[#0B1215] text-[#F7F6F2] hover:bg-[#059669]",
    lightIcons: true,
  },
};

function detectNavSurfaceMode(mobileOpen: boolean): NavSurfaceMode {
  if (mobileOpen) return "light-glass";
  if (window.scrollY <= 16) return "top";
  const lightSections = document.querySelectorAll("[data-nav-surface='light']");
  for (const section of lightSections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= 64 && rect.bottom > 64) {
      return "light-glass";
    }
  }
  return "dark-glass";
}

export function LandingNav(): React.JSX.Element {
  const t = useTranslations("landing.nav");
  const [navMode, setNavMode] = useState<NavSurfaceMode>("top");
  const [mobileOpen, setMobileOpen] = useState(false);
  const progressRef = useScrollProgressBar<HTMLDivElement>();

  useEffect(() => {
    const syncTone = (): void => {
      setNavMode(detectNavSurfaceMode(mobileOpen));
    };
    syncTone();
    window.addEventListener("scroll", syncTone, { passive: true });
    window.addEventListener("resize", syncTone, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncTone);
      window.removeEventListener("resize", syncTone);
    };
  }, [mobileOpen]);

  const activeMode: NavSurfaceMode = mobileOpen ? "light-glass" : navMode;
  const tones = NAV_TONE_STYLES[activeMode];
  const headerTone = tones.header;
  const linkTone = tones.link;
  const ctaTone = tones.cta;
  const lightSurface = tones.lightIcons;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow,color] duration-300 ease-out ${headerTone}`}>
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[#059669]"
        style={{ transform: "scaleX(0)" }}
      />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="civy-press inline-flex items-center rounded-md py-1"
          aria-label={t("homeAria")}
        >
          <CivyHorizontalLockup
            mode={lightSurface ? "paper" : "ink"}
            markClassName="h-6 w-auto"
            textClassName="text-xl"
          />
        </button>

        <nav className="hidden md:flex items-center gap-8" aria-label={t("primaryAria")}>
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} className={`text-sm font-medium transition-colors ${linkTone}`}>
              {t(item.key)}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LandingLocalePicker tone={lightSurface ? "paper" : "ink"} />
          <StudioTransitionLink
            href="/login"
            className={`hidden sm:inline-flex text-sm font-medium transition-colors ${linkTone}`}
          >
            {t("logIn")}
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/dashboard"
            className={`civy-press hidden sm:inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${ctaTone}`}
          >
            {t("startFree")}
          </StudioTransitionLink>
          <button
            type="button"
            className={`civy-press inline-flex size-9 items-center justify-center rounded-lg md:hidden ${linkTone}`}
            aria-label={mobileOpen ? t("closeMenuAria") : t("openMenuAria")}
            aria-expanded={mobileOpen}
            onClick={() => { setMobileOpen((prev) => !prev); }}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <MobileNavDrawer open={mobileOpen} onClose={() => { setMobileOpen(false); }} />
    </header>
  );
}
