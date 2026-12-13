"use client";

import type React from "react";
import { useState } from "react";
import { Globe, Menu, X } from "lucide-react";
import { useLocale } from "next-intl";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from "@/lib/locales";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";

const NAV_LINKS = [
  { href: "#workbench", label: "Product" },
  { href: "#templates", label: "Templates" },
  { href: "#capabilities", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
] as const;

function switchLocaleCookie(locale: Locale): void {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

export function LandingLocalePicker({ darkSurface = false }: { darkSurface?: boolean }): React.JSX.Element {
  const currentLocale = useLocale();
  const baseText = darkSurface ? "text-[#E5E3DB] hover:text-[#F7F6F2]" : "text-[#38474E] hover:text-[#0B1215]";
  const borderTone = darkSurface ? "border-[#38474E]" : "border-[#E5E3DB]";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Select language"
        className={`civy-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors ${borderTone} ${baseText}`}
      >
        <Globe className="size-3.5" aria-hidden="true" />
        <span>{currentLocale}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8}>
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            onClick={() => { switchLocaleCookie(locale); }}
          >
            <span className="flex w-full items-center justify-between gap-4">
              <span>{LOCALE_LABELS[locale]}</span>
              <span className="font-mono text-[11px] uppercase opacity-60">{locale}</span>
            </span>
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
    <div className="border-t border-[#E5E3DB] bg-[#F7F6F2] px-4 pb-5 pt-3 md:hidden">
      <div className="flex flex-col gap-1">
        {NAV_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B1215] hover:bg-[#EDEAE1]"
          >
            {item.label}
          </a>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E3DB] pt-4">
        <StudioTransitionLink
          href="/login"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-lg border border-[#0B1215] px-4 py-2.5 text-sm font-semibold text-[#0B1215]"
        >
          Log in
        </StudioTransitionLink>
        <StudioTransitionLink
          href="/dashboard"
          onClick={onClose}
          className="civy-press inline-flex items-center justify-center rounded-lg bg-[#059669] px-4 py-2.5 text-sm font-semibold text-[#F7F6F2]"
        >
          Start building free
        </StudioTransitionLink>
      </div>
    </div>
  );
}

export function LandingNav(): React.JSX.Element {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E3DB] bg-[#F7F6F2]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="civy-press inline-flex items-center rounded-md py-1"
          aria-label="civy.live home"
        >
          <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" />
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary sections">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#38474E] transition-colors hover:text-[#0B1215]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <LandingLocalePicker />
          <StudioTransitionLink
            href="/login"
            className="civy-press hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-semibold text-[#0B1215] hover:bg-[#EDEAE1]"
          >
            Log in
          </StudioTransitionLink>
          <StudioTransitionLink
            href="/dashboard"
            className="civy-press hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0B1215] px-4 py-2 text-sm font-semibold text-[#F7F6F2] transition-colors hover:bg-[#059669]"
          >
            Start free
          </StudioTransitionLink>
          <button
            type="button"
            className="civy-press inline-flex size-9 items-center justify-center rounded-lg border border-[#E5E3DB] text-[#0B1215] md:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => { setMobileOpen((prev) => !prev); }}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <MobileNavDrawer open={mobileOpen} onClose={() => { setMobileOpen(false); }} />
    </header>
  );
}
