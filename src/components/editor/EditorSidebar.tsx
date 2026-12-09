"use client";

import type * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  BriefcaseIcon,
  GraduationCapIcon,
  HistoryIcon,
  HomeIcon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusIcon,
  SparklesIcon,
  TextIcon,
  WrenchIcon,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { useResumeStore, SECTION_TEMPLATES } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import { createJohnDoeResume } from "@/lib/sample-data";
import { useUser } from "@/contexts/UserContext";
import { useSave } from "@/contexts/SaveContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
} from "@/components/ui/dialog";
import { VersionHistory } from "@/components/editor/VersionHistory";
import { ResumeSettingsDialog } from "@/components/editor/ResumeSettingsDialog";
import { TemplatePicker } from "@/components/editor/TemplatePicker";
import { SectionGuide } from "@/components/editor/SectionGuide";
import { UserNav } from "@/components/UserNav";

const SECTION_ICON_MAP = {
  experience: BriefcaseIcon,
  education: GraduationCapIcon,
  skills: WrenchIcon,
  summary: TextIcon,
  custom: PlusIcon,
} as const;

function resolveSidebarUserLabel(metadata: unknown, email: string | undefined): string {
  if (typeof metadata === "object" && metadata !== null && "display_name" in metadata) {
    const raw = (metadata as { display_name?: unknown }).display_name;
    if (typeof raw === "string" && raw.trim().length > 0) return raw.trim();
  }
  return email && email.length > 0 ? email : "Unknown";
}

function SidebarTopHeader({
  isCollapsed,
  userLabel,
  userHeading,
  onToggleSidebar,
  onNavigateDashboard,
}: {
  isCollapsed: boolean;
  userLabel: string;
  userHeading: string;
  onToggleSidebar: () => void;
  onNavigateDashboard: () => void;
}): React.JSX.Element {
  return (
    <SidebarHeader className="p-2">
      <SidebarMenu>
        <SidebarMenuItem>
          <div className={cn("flex items-center px-2 py-1", isCollapsed ? "justify-center" : "justify-between")}>
            <div className="flex items-center gap-2">
              {!isCollapsed ? <UserNav /> : null}
              {!isCollapsed ? (
                <div className="flex flex-col gap-0.5 leading-none overflow-hidden text-sm">
                  <span className="font-semibold truncate max-w-32">{userHeading}</span>
                  <span className="text-xs text-muted-foreground truncate max-w-32">{userLabel}</span>
                </div>
              ) : null}
            </div>
            {!isCollapsed ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleSidebar}
                className="size-8 rounded-lg hover:bg-accent"
                aria-label="Toggle Sidebar"
              >
                <PanelLeftClose className="size-4" />
              </Button>
            ) : null}
          </div>
        </SidebarMenuItem>
        {isCollapsed ? (
          <SidebarMenuItem>
            <SidebarMenuButton onClick={onToggleSidebar} tooltip="Toggle Sidebar">
              <PanelLeftOpen className="size-4" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
        <SidebarMenuItem>
          <SidebarMenuButton tooltip={isCollapsed ? "Dashboard" : undefined} onClick={onNavigateDashboard}>
            <HomeIcon className="size-4" />
            <span>Dashboard</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  );
}

function AddSectionSidebarGroup({
  isCollapsed,
  atSectionLimit,
}: {
  isCollapsed: boolean;
  atSectionLimit: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const tForm = useTranslations("editor.formEditor");
  const sectionKeys = Object.keys(SECTION_TEMPLATES) as (keyof typeof SECTION_ICON_MAP)[];

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{t("sections")}</SidebarGroupLabel>
      <SidebarGroupContent>
        {isCollapsed ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip={tForm("addSection")}>
                <PlusIcon />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : (
          <div className="space-y-1">
            {sectionKeys.map((key) => {
              const Icon = SECTION_ICON_MAP[key];
              return (
                <Button
                  key={key}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    useResumeStore.getState().addSection(key, tForm(key));
                  }}
                  disabled={atSectionLimit}
                  className="justify-start w-full"
                >
                  <Icon className="size-4 mr-2" />
                  {tForm(key)}
                </Button>
              );
            })}
            {atSectionLimit ? (
              <p className="text-xs text-muted-foreground px-2 py-1">
                Maximum {RESUME_LIMITS.MAX_SECTIONS} sections
              </p>
            ) : null}
          </div>
        )}
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function UnsavedChangesDialog({
  navTarget,
  onClose,
  onSaveAndLeave,
}: {
  navTarget: string | null;
  onClose: () => void;
  onSaveAndLeave: (target: string) => void;
}): React.JSX.Element {
  return (
    <Dialog open={navTarget !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogDescription>You have unsaved changes. What would you like to do?</DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex gap-2 justify-end">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="outline"
            onClick={() => {
              const target = navTarget ?? "/dashboard";
              onClose();
              window.location.assign(target);
            }}
          >
            Discard
          </Button>
          <Button
            onClick={() => {
              const target = navTarget ?? "/dashboard";
              onClose();
              onSaveAndLeave(target);
            }}
          >
            Save &amp; leave
          </Button>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}

export function EditorSidebar(): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("editor.sidebar");
  const { state: sidebarState, toggleSidebar } = useSidebar();
  const isCollapsed = sidebarState === "collapsed";
  const resume = useResumeStore((s) => s.resume);
  const setResume = useResumeStore((s) => s.setResume);
  const { user } = useUser();
  const { saveNow, isDirty } = useSave();
  const [navTarget, setNavTarget] = useState<string | null>(null);

  const handleAutoPopulate = (): void => {
    const sample = createJohnDoeResume(resume.metadata.template || "modern");
    setResume({
      ...resume,
      title: resume.title || "My First Resume",
      personal: sample.personal ?? resume.personal,
      sections: sample.sections ?? resume.sections,
      metadata: { ...resume.metadata, ...sample.metadata },
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <TooltipProvider>
      <Sidebar collapsible="icon" className="border-e">
        <SidebarTopHeader
          isCollapsed={isCollapsed}
          userLabel={resolveSidebarUserLabel(user?.user_metadata, user?.email)}
          userHeading={t("user")}
          onToggleSidebar={toggleSidebar}
          onNavigateDashboard={() => {
            if (isDirty) setNavTarget("/dashboard");
            else router.push("/dashboard");
          }}
        />
        <SidebarSeparator />

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{t("menu")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem><SectionGuide isCollapsed={isCollapsed} /></SidebarMenuItem>
                <SidebarMenuItem><TemplatePicker isCollapsed={isCollapsed} /></SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={isCollapsed ? t("autoPopulate") : undefined}
                    onClick={handleAutoPopulate}
                  >
                    <SparklesIcon />
                    <span>{t("autoPopulate")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator />
          <AddSectionSidebarGroup
            isCollapsed={isCollapsed}
            atSectionLimit={resume.sections.length >= RESUME_LIMITS.MAX_SECTIONS}
          />
        </SidebarContent>

        <SidebarFooter className="p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <VersionHistory
                resumeId={resume.id}
                trigger={
                  <SidebarMenuButton tooltip={isCollapsed ? t("versionHistory") : undefined}>
                    <HistoryIcon />
                    <span>{t("versionHistory")}</span>
                  </SidebarMenuButton>
                }
              />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <ResumeSettingsDialog isCollapsed={isCollapsed} />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <UnsavedChangesDialog
        navTarget={navTarget}
        onClose={() => { setNavTarget(null); }}
        onSaveAndLeave={(target) => {
          void saveNow().then(() => { window.location.assign(target); });
        }}
      />
    </TooltipProvider>
  );
}
