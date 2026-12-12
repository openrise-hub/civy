"use client";

import type * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  BarChart3,
  FileText,
  Lock,
  Menu,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { UserNav } from "@/components/UserNav";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { useUser } from "@/contexts/UserContext";
import { createResume } from "@/lib/resumes/actions";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  sidebarSlot?: React.ReactNode;
  isAtLimit?: boolean;
  resumeCount?: number;
  maxResumes?: number;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function ShellBrandLink({ onNavigate }: { onNavigate?: () => void }): React.JSX.Element {
  return (
    <Link
      href="/dashboard"
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className="inline-flex items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity hover:opacity-85"
      aria-label="civy.live"
    >
      <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" className="dark:hidden" />
      <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" className="hidden dark:inline-flex" />
    </Link>
  );
}

function ShellNavList({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  const navItems: NavItem[] = [
    { href: "/dashboard", label: t("title"), icon: FileText, exact: true },
    { href: "/dashboard/analytics", label: t("analytics"), icon: BarChart3 },
    { href: "/dashboard/trash", label: t("trash"), icon: Trash2 },
    { href: "/dashboard/settings", label: t("settings"), icon: Settings },
  ];

  return (
    <nav className="space-y-0.5 px-2.5" aria-label="Workspace navigation">
      {navItems.map((item) => {
        const active = isNavActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className={cn(
              "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-foreground font-medium"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
            )}
          >
            {active ? (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-primary" />
            ) : null}
            <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "opacity-75")} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarUpgradeCard({
  isPremium,
  resumeCount,
  maxResumes,
  onNavigate,
}: {
  isPremium: boolean;
  resumeCount: number | undefined;
  maxResumes: number | undefined;
  onNavigate?: () => void;
}): React.JSX.Element | null {
  const tSettings = useTranslations("settings");
  if (isPremium) return null;

  return (
    <Link
      href="/upgrade"
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/60"
    >
      <div className="min-w-0">
        <div className="truncate">{tSettings("upgradeToPro")}</div>
        {resumeCount !== undefined && maxResumes !== undefined ? (
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {resumeCount} / {maxResumes}
          </div>
        ) : null}
      </div>
      <ArrowUpRight className="size-3.5 shrink-0 text-primary" />
    </Link>
  );
}

function SidebarBody({
  pathname,
  isAtLimit,
  isPremium,
  resumeCount,
  maxResumes,
  sidebarSlot,
  onNavigate,
}: {
  pathname: string;
  isAtLimit: boolean;
  isPremium: boolean;
  resumeCount: number | undefined;
  maxResumes: number | undefined;
  sidebarSlot: React.ReactNode;
  onNavigate?: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center px-4 border-b border-sidebar-border">
        <ShellBrandLink {...(onNavigate ? { onNavigate } : {})} />
      </div>

      <div className="p-3 space-y-2">
        <form action={createResume}>
          <Button type="submit" disabled={isAtLimit} className="w-full justify-center">
            {isAtLimit ? <Lock className="size-4" /> : <Plus className="size-4" />}
            {isAtLimit ? t("limitReached") : t("createNew")}
          </Button>
        </form>
        {isPremium ? (
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center text-xs"
            render={<Link href="/onboarding" {...(onNavigate ? { onClick: onNavigate } : {})} />}
          >
            {t("guidedSetup")}
          </Button>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto pb-4 space-y-5">
        <ShellNavList pathname={pathname} {...(onNavigate ? { onNavigate } : {})} />
        {sidebarSlot ? (
          <div className="border-t border-sidebar-border pt-4 px-2.5">{sidebarSlot}</div>
        ) : null}
      </div>

      <div className="mt-auto border-t border-sidebar-border p-3 space-y-2.5">
        <SidebarUpgradeCard
          isPremium={isPremium}
          resumeCount={resumeCount}
          maxResumes={maxResumes}
          {...(onNavigate ? { onNavigate } : {})}
        />

        <div className="flex items-center justify-between gap-1 px-0.5">
          <UserNav />
          <div className="flex items-center gap-0.5">
            <ThemeSwitcher />
            <LanguageToggle />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  sidebarSlot,
  isAtLimit = false,
  resumeCount,
  maxResumes,
}: AppShellProps): React.JSX.Element {
  const pathname = usePathname();
  const { isPremium } = useUser();
  const t = useTranslations("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col border-e border-sidebar-border bg-sidebar sticky top-0 h-dvh">
        <SidebarBody
          pathname={pathname}
          isAtLimit={isAtLimit}
          isPremium={isPremium}
          resumeCount={resumeCount}
          maxResumes={maxResumes}
          sidebarSlot={sidebarSlot}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 md:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => { setMobileOpen(true); }}
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </Button>
            <ShellBrandLink />
          </div>
          <div className="flex items-center gap-1.5">
            <form action={createResume}>
              <Button type="submit" size="sm" disabled={isAtLimit}>
                {isAtLimit ? <Lock className="size-3.5" /> : <Plus className="size-3.5" />}
                <span>{t("createNew")}</span>
              </Button>
            </form>
            <UserNav />
          </div>
        </header>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetPopup side="left" className="w-72 p-0 bg-sidebar">
            <SidebarBody
              pathname={pathname}
              isAtLimit={isAtLimit}
              isPremium={isPremium}
              resumeCount={resumeCount}
              maxResumes={maxResumes}
              sidebarSlot={sidebarSlot}
              onNavigate={() => { setMobileOpen(false); }}
            />
          </SheetPopup>
        </Sheet>

        <main className="flex-1 w-full">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
