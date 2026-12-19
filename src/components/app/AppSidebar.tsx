"use client";

import type * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  BarChart3,
  BookMarked,
  Building2,
  ChevronRight,
  FileText,
  Lock,
  Menu,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { UserNav } from "@/components/UserNav";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { cn } from "@/lib/utils";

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

export function ShellBrandLink({ onNavigate }: { onNavigate?: () => void }): React.JSX.Element {
  return (
    <Link
      href="/dashboard"
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className="inline-flex items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity hover:opacity-85"
      aria-label="civy.live"
    >
      <span className="inline-flex dark:hidden">
        <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" />
      </span>
      <span className="hidden dark:inline-flex">
        <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
      </span>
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
    { href: "/dashboard/ledger", label: t("careerLedger"), icon: BookMarked },
    { href: "/dashboard/organizations", label: t("organizations"), icon: Building2 },
    { href: "/dashboard/analytics", label: t("analytics"), icon: BarChart3 },
    { href: "/dashboard/trash", label: t("trash"), icon: Trash2 },
    { href: "/dashboard/settings", label: t("settings"), icon: Settings },
  ];

  return (
    <nav className="space-y-0.5 px-2.5" aria-label={t("navAria")}>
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
              <span className="absolute start-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-primary" />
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
  onOpenUpgrade,
}: {
  isPremium: boolean;
  resumeCount: number;
  maxResumes: number;
  onOpenUpgrade: () => void;
}): React.JSX.Element | null {
  const tSettings = useTranslations("settings");
  if (isPremium) return null;

  return (
    <button
      type="button"
      onClick={onOpenUpgrade}
      className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-start text-xs font-medium text-foreground transition-colors hover:border-primary/60"
    >
      <div className="min-w-0">
        <div className="truncate">{tSettings("upgradeToPro")}</div>
        <div className="text-[11px] text-muted-foreground tabular-nums">
          {resumeCount} / {maxResumes}
        </div>
      </div>
      <ChevronRight className="size-3.5 shrink-0 text-primary rtl:rotate-180" />
    </button>
  );
}

function renderCreateIcon(isCreating: boolean, isAtLimit: boolean, creatingAria: string): React.JSX.Element {
  if (isCreating) return <ThinkingOrb state="solving" size={20} aria-label={creatingAria} />;
  if (isAtLimit) return <Lock className="size-4" />;
  return <Plus className="size-4" />;
}

export function CreateResumeButton({
  isAtLimit,
  isCreating,
  onCreate,
  fullWidth,
}: {
  isAtLimit: boolean;
  isCreating: boolean;
  onCreate: () => void;
  fullWidth: boolean;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <Button
      size={fullWidth ? "default" : "sm"}
      disabled={isCreating}
      onClick={onCreate}
      className={fullWidth ? "w-full justify-center" : undefined}
    >
      {renderCreateIcon(isCreating, isAtLimit, t("creatingResumeAria"))}
      <span>{isAtLimit ? t("limitReached") : t("createNew")}</span>
    </Button>
  );
}

function SidebarActions({
  isAtLimit,
  isCreating,
  onCreate,
  onOpenImport,
  onNavigate,
}: {
  isAtLimit: boolean;
  isCreating: boolean;
  onCreate: () => void;
  onOpenImport: () => void;
  onNavigate?: (() => void) | undefined;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <div className="p-3 space-y-2">
      <CreateResumeButton isAtLimit={isAtLimit} isCreating={isCreating} onCreate={onCreate} fullWidth />
      <Button variant="outline" size="sm" onClick={onOpenImport} className="w-full justify-center text-xs">
        <Upload className="size-3.5" />
        <span>{t("importButton")}</span>
      </Button>
      {!isAtLimit ? (
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-center text-xs text-muted-foreground hover:text-foreground"
          render={<Link href="/onboarding" {...(onNavigate ? { onClick: onNavigate } : {})} />}
        >
          {t("guidedSetup")}
        </Button>
      ) : null}
    </div>
  );
}

export function SidebarBody({
  pathname,
  isAtLimit,
  isCreating,
  isPremium,
  resumeCount,
  maxResumes,
  sidebarSlot,
  onCreate,
  onOpenImport,
  onOpenPalette,
  onOpenUpgrade,
  onNavigate,
}: {
  pathname: string;
  isAtLimit: boolean;
  isCreating: boolean;
  isPremium: boolean;
  resumeCount: number;
  maxResumes: number;
  sidebarSlot: React.ReactNode;
  onCreate: () => void;
  onOpenImport: () => void;
  onOpenPalette: () => void;
  onOpenUpgrade: () => void;
  onNavigate?: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-sidebar-border">
        <ShellBrandLink {...(onNavigate ? { onNavigate } : {})} />
        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden md:inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          title={t("quickActionsTitle")}
        >
          <Search className="size-2.5" />
          <span>Ctrl+K</span>
        </button>
      </div>
      <SidebarActions
        isAtLimit={isAtLimit}
        isCreating={isCreating}
        onCreate={onCreate}
        onOpenImport={onOpenImport}
        onNavigate={onNavigate}
      />
      <div className="flex-1 overflow-y-auto pb-4 space-y-5">
        <ShellNavList pathname={pathname} {...(onNavigate ? { onNavigate } : {})} />
        {sidebarSlot ? (
          <div className="border-t border-sidebar-border pt-4 px-2.5">{sidebarSlot}</div>
        ) : null}
      </div>
      <div className="mt-auto border-t border-sidebar-border p-3 space-y-2.5">
        <SidebarUpgradeCard isPremium={isPremium} resumeCount={resumeCount} maxResumes={maxResumes} onOpenUpgrade={onOpenUpgrade} />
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

export function MobileShellBar({
  isAtLimit,
  isCreating,
  onOpenMenu,
  onCreate,
}: {
  isAtLimit: boolean;
  isCreating: boolean;
  onOpenMenu: () => void;
  onCreate: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 md:hidden">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" onClick={onOpenMenu} aria-label={t("openNavAria")}>
          <Menu className="size-4" />
        </Button>
        <ShellBrandLink />
      </div>
      <div className="flex items-center gap-1.5">
        <CreateResumeButton isAtLimit={isAtLimit} isCreating={isCreating} onCreate={onCreate} fullWidth={false} />
        <UserNav />
      </div>
    </header>
  );
}
