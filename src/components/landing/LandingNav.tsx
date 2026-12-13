"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Globe, Menu, X } from "lucide-react";
import { useLocale } from "next-intl";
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
  { href: "#workbench", label: "Workbench" },
  { href: "#templates", label: "Templates" },
  { href: "#capabilities", label: "Features" },
  { href: "#pricing", label: "Pricing" },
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
  const label = getLocaleLabel(currentLocale);
  const textTone =
    tone === "ink"
      ? "text-[#F7F6F2]/85 hover:text-[#F7F6F2]"
      : "text-[#38474E] hover:text-[#0B1215]";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Select language"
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
            {item.label}
          </a>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E5E3DB] pt-4">
        <StudioTransitionLink
          href="/login"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-xl border border-[#0B1215] px-4 py-2.5 text-sm font-semibold text-[#0B1215]"
        >
          Log in
        </StudioTransitionLink>
        <StudioTransitionLink
          href="/dashboard"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-xl bg-[#059669] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2]"
        >
          Start free
        </StudioTransitionLink>
      </div>
    </div>
  );
}

export function LandingNav(): React.JSX.Element {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const progressRef = useScrollProgressBar<HTMLDivElement>();

  useEffect(() => {
    const onScroll = (): void => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); };
  }, []);

  const lightSurface = scrolled || mobileOpen;
  const headerTone = lightSurface
    ? "border-b border-[#E5E3DB] bg-[#F7F6F2]/94 backdrop-blur-md text-[#0B1215]"
    : "border-b border-transparent bg-transparent text-[#F7F6F2]";
  const linkTone = lightSurface
    ? "text-[#38474E] hover:text-[#0B1215]"
    : "text-[#F7F6F2]/85 hover:text-[#F7F6F2]";
  const ctaTone = lightSurface
    ? "bg-[#0B1215] text-[#F7F6F2] hover:bg-[#059669]"
    : "bg-[#F7F6F2] text-[#0B1215] hover:bg-[#059669] hover:text-[#F7F6F2]";

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${headerTone}`}>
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
          aria-label="civy.live home"
        >
          <CivyHorizontalLockup
            mode={lightSurface ? "paper" : "ink"}
            markClassName="h-6 w-auto"
            textClassName="text-xl"
          />
        </button>

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary sections">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} className={`text-sm font-medium transition-colors ${linkTone}`}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LandingLocalePicker tone={lightSurface ? "paper" : "ink"} />
          <StudioTransitionLink
            href="/login"
            className={`hidden sm:inline-flex text-sm font-medium transition-colors ${linkTone}`}
          >
            Log in
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/dashboard"
            className={`civy-press hidden sm:inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${ctaTone}`}
          >
            Start free
          </StudioTransitionLink>
          <button
            type="button"
            className={`civy-press inline-flex size-9 items-center justify-center rounded-lg md:hidden ${linkTone}`}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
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
