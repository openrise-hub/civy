"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { UserNav } from "@/components/UserNav";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { useUser } from "@/contexts/UserContext";
import { createResumeSafe } from "@/lib/resumes/actions";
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
      className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/60"
    >
      <div className="min-w-0">
        <div className="truncate">{tSettings("upgradeToPro")}</div>
        <div className="text-[11px] text-muted-foreground tabular-nums">
          {resumeCount} / {maxResumes}
        </div>
      </div>
      <ArrowUpRight className="size-3.5 shrink-0 text-primary" />
    </button>
  );
}

function renderCreateIcon(isCreating: boolean, isAtLimit: boolean): React.JSX.Element {
  if (isCreating) return <ThinkingOrb state="solving" size={20} aria-label="Creating resume" />;
  if (isAtLimit) return <Lock className="size-4" />;
  return <Plus className="size-4" />;
}

function CreateResumeButton({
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
      {renderCreateIcon(isCreating, isAtLimit)}
      <span>{isAtLimit ? t("limitReached") : t("createNew")}</span>
    </Button>
  );
}

function SidebarBody({
  pathname,
  isAtLimit,
  isCreating,
  isPremium,
  resumeCount,
  maxResumes,
  sidebarSlot,
  onCreate,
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
  onOpenUpgrade: () => void;
  onNavigate?: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center px-4 border-b border-sidebar-border">
        <ShellBrandLink {...(onNavigate ? { onNavigate } : {})} />
      </div>

      <div className="p-3 space-y-2">
        <CreateResumeButton
          isAtLimit={isAtLimit}
          isCreating={isCreating}
          onCreate={onCreate}
          fullWidth
        />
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
          onOpenUpgrade={onOpenUpgrade}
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

function MobileShellBar({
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
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 md:hidden">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" onClick={onOpenMenu} aria-label="Open navigation">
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

export function AppShell({
  children,
  sidebarSlot,
  isAtLimit: isAtLimitProp,
  resumeCount: resumeCountProp,
  maxResumes: maxResumesProp,
}: AppShellProps): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const userState = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [isCreating, startCreateTransition] = useTransition();

  const resumeCount = resumeCountProp ?? userState.resumeCount;
  const maxResumes = maxResumesProp ?? userState.maxResumes;
  const isAtLimit = isAtLimitProp ?? userState.isAtLimit;

  const handleCreate = (): void => {
    if (isAtLimit && !userState.isPremium) {
      setMobileOpen(false);
      setUpgradeOpen(true);
      return;
    }
    startCreateTransition(async () => {
      const result = await createResumeSafe();
      if (!result.ok) {
        if (result.code === "LIMIT_REACHED") {
          setMobileOpen(false);
          setUpgradeOpen(true);
        } else {
          toastManager.add({ type: "error", title: result.error });
        }
        return;
      }
      setMobileOpen(false);
      router.push(`/editor/${result.id}`);
    });
  };

  return (
    <div className="flex min-h-dvh w-full bg-background text-foreground">
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col border-e border-sidebar-border bg-sidebar sticky top-0 h-dvh">
        <SidebarBody
          pathname={pathname}
          isAtLimit={isAtLimit}
          isCreating={isCreating}
          isPremium={userState.isPremium}
          resumeCount={resumeCount}
          maxResumes={maxResumes}
          sidebarSlot={sidebarSlot}
          onCreate={handleCreate}
          onOpenUpgrade={() => { setUpgradeOpen(true); }}
        />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileShellBar
          isAtLimit={isAtLimit}
          isCreating={isCreating}
          onOpenMenu={() => { setMobileOpen(true); }}
          onCreate={handleCreate}
        />
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetPopup side="left" className="w-72 p-0 bg-sidebar">
            <SidebarBody
              pathname={pathname}
              isAtLimit={isAtLimit}
              isCreating={isCreating}
              isPremium={userState.isPremium}
              resumeCount={resumeCount}
              maxResumes={maxResumes}
              sidebarSlot={sidebarSlot}
              onCreate={handleCreate}
              onOpenUpgrade={() => { setMobileOpen(false); setUpgradeOpen(true); }}
              onNavigate={() => { setMobileOpen(false); }}
            />
          </SheetPopup>
        </Sheet>
        <main className="flex-1 w-full civy-view-enter">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
      <UpgradeModal
        trigger={null}
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        isPremium={userState.isPremium}
        currentTier={userState.profile?.premium_tier ?? null}
      />
    </div>
  );
}
