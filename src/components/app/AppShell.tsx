"use client";

import type * as React from "react";
import { useCallback, useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  BarChart3,
  FileText,
  Moon,
  Plus,
  Settings,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { ImportResumeDialog } from "@/components/dashboard/ImportResumeDialog";
import { CommandPalette, type CommandItem } from "@/components/app/CommandPalette";
import { MobileShellBar, SidebarBody } from "@/components/app/AppSidebar";
import { useToggleTheme } from "@/components/app/ThemeSwitcher";
import { useDashboardShell } from "@/components/app/DashboardShellContext";
import { useUser } from "@/contexts/UserContext";
import { createResumeSafe } from "@/lib/resumes/actions";

interface AppShellProps {
  children: React.ReactNode;
  sidebarSlot?: React.ReactNode;
  isAtLimit?: boolean;
  resumeCount?: number;
  maxResumes?: number;
}

function useShellCommands({
  onCreate,
  onOpenImport,
}: {
  onCreate: () => void;
  onOpenImport: () => void;
}): CommandItem[] {
  const t = useTranslations("dashboard.commands");
  const router = useRouter();
  const { isDark, toggleTheme } = useToggleTheme();

  return useMemo<CommandItem[]>(() => [
    { id: "new", label: t("newBlank"), group: t("groupCreate"), icon: Plus, onSelect: onCreate },
    {
      id: "import",
      label: t("importResume"),
      group: t("groupCreate"),
      keywords: "upload pdf yaml json csv rendercv",
      icon: Upload,
      onSelect: onOpenImport,
    },
    { id: "nav-resumes", label: t("goResumes"), group: t("groupNavigate"), icon: FileText, onSelect: () => { router.push("/dashboard"); } },
    { id: "nav-analytics", label: t("goAnalytics"), group: t("groupNavigate"), icon: BarChart3, onSelect: () => { router.push("/dashboard/analytics"); } },
    { id: "nav-trash", label: t("goTrash"), group: t("groupNavigate"), icon: Trash2, onSelect: () => { router.push("/dashboard/trash"); } },
    { id: "nav-settings", label: t("goSettings"), group: t("groupNavigate"), icon: Settings, onSelect: () => { router.push("/dashboard/settings"); } },
    {
      id: "theme",
      label: isDark ? t("lightMode") : t("darkMode"),
      group: t("groupAppearance"),
      icon: isDark ? Sun : Moon,
      onSelect: toggleTheme,
    },
  ], [isDark, onCreate, onOpenImport, router, t, toggleTheme]);
}

function useCreateResumeAction(
  isAtLimit: boolean,
  isPremium: boolean,
  onLimit: () => void,
  onCloseMobile: () => void,
): { isCreating: boolean; handleCreate: () => void } {
  const router = useRouter();
  const [isCreating, startCreateTransition] = useTransition();

  const handleCreate = useCallback((): void => {
    if (isAtLimit && !isPremium) {
      onCloseMobile();
      onLimit();
      return;
    }
    startCreateTransition(async () => {
      const result = await createResumeSafe();
      if (!result.ok) {
        if (result.code === "LIMIT_REACHED") { onCloseMobile(); onLimit(); }
        else toastManager.add({ type: "error", title: result.error });
        return;
      }
      onCloseMobile();
      router.push(`/editor/${result.id}`);
    });
  }, [isAtLimit, isPremium, onCloseMobile, onLimit, router]);

  return { isCreating, handleCreate };
}

function resolveShellCounts(
  props: AppShellProps,
  userState: ReturnType<typeof useUser>,
): { resumeCount: number; maxResumes: number; isAtLimit: boolean } {
  return {
    resumeCount: props.resumeCount ?? userState.resumeCount,
    maxResumes: props.maxResumes ?? userState.maxResumes,
    isAtLimit: props.isAtLimit ?? userState.isAtLimit,
  };
}

export function AppShell(props: AppShellProps): React.JSX.Element {
  const { children, sidebarSlot: sidebarSlotProp } = props;
  const pathname = usePathname();
  const userState = useUser();
  const shellCtx = useDashboardShell();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [localImportOpen, setLocalImportOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const importOpen = shellCtx ? shellCtx.importOpen : localImportOpen;
  const setImportOpen = shellCtx ? shellCtx.setImportOpen : setLocalImportOpen;
  const sidebarSlot = sidebarSlotProp ?? shellCtx?.sidebarSlot ?? null;
  const { resumeCount, maxResumes, isAtLimit } = resolveShellCounts(props, userState);

  const openUpgrade = useCallback((): void => { setUpgradeOpen(true); }, []);
  const closeMobile = useCallback((): void => { setMobileOpen(false); }, []);
  const handleOpenImport = useCallback((): void => { setImportOpen(true); }, [setImportOpen]);
  const { isCreating, handleCreate } = useCreateResumeAction(isAtLimit, userState.isPremium, openUpgrade, closeMobile);
  const commandItems = useShellCommands({ onCreate: handleCreate, onOpenImport: handleOpenImport });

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
          onOpenImport={handleOpenImport}
          onOpenPalette={() => { setPaletteOpen(true); }}
          onOpenUpgrade={() => { setUpgradeOpen(true); }}
        />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileShellBar isAtLimit={isAtLimit} isCreating={isCreating} onOpenMenu={() => { setMobileOpen(true); }} onCreate={handleCreate} />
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
              onOpenImport={() => { setMobileOpen(false); setImportOpen(true); }}
              onOpenPalette={() => { setMobileOpen(false); setPaletteOpen(true); }}
              onOpenUpgrade={() => { setMobileOpen(false); setUpgradeOpen(true); }}
              onNavigate={() => { setMobileOpen(false); }}
            />
          </SheetPopup>
        </Sheet>
        <main className="flex-1 w-full">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 civy-view-enter">{children}</div>
        </main>
      </div>
      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} isPremium={userState.isPremium} currentTier={userState.profile?.premium_tier ?? null} />
      <ImportResumeDialog open={importOpen} onOpenChange={setImportOpen} onLimitReached={() => { setUpgradeOpen(true); }} />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={commandItems} />
    </div>
  );
}
