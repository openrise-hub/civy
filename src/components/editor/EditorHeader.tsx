"use client";

import type * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  History,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Redo2,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { TemplatePicker } from "@/components/editor/TemplatePicker";
import { ResumeSettingsDialog } from "@/components/editor/ResumeSettingsDialog";
import { VersionHistory } from "@/components/editor/VersionHistory";
import { SectionGuide } from "@/components/editor/SectionGuide";
import { ShareModal } from "@/components/editor/ShareModal";
import { DownloadButton } from "@/components/editor/DownloadButton";
import { BlindBrandExportButton } from "@/components/editor/BlindBrandExportDialog";
import { ReadinessPill } from "@/components/editor/ReadinessPill";
import {
  DocumentTabSwitcher,
  EditableTitle,
  EditorExportMenuItems,
  MobilePaneSwitcher,
  SaveStatusButton,
  UnsavedLeaveDialog,
  type EditorDocumentTab,
} from "@/components/editor/EditorHeaderParts";

export type { EditorDocumentTab };
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { UserNav } from "@/components/UserNav";
import { useResumeStore } from "@/stores/useResumeStore";
import { useSave } from "@/contexts/SaveContext";
import { createJohnDoeResume } from "@/lib/sample-data";
import {
  downloadTextFile,
  serializeResumeToJson,
  serializeResumeToYaml,
} from "@/lib/resumes/import-export";
import { serializeResumeToJsonResume } from "@/lib/resumes/json-resume-export";
import { downloadBlobFile, generateResumeDocxBlob } from "@/lib/resumes/docx-export";
import { toastManager } from "@/components/ui/toast";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";

interface EditorHeaderProps {
  resumeId: string;
  initialIsPublic: boolean;
  initialSlug: string | null;
  isMobile: boolean;
  mobilePane: "edit" | "preview";
  onMobilePaneChange: (pane: "edit" | "preview") => void;
  isFormCollapsed: boolean;
  onToggleFormCollapsed: () => void;
  activeTab: EditorDocumentTab;
  onTabChange: (tab: EditorDocumentTab) => void;
}

function EditorCenterTray({
  resumeId,
  onExportDocx,
  onFillSample,
  onExportJson,
  onExportJsonResume,
  onExportYaml,
}: {
  resumeId: string;
  onExportDocx: () => void;
  onFillSample: () => void;
  onExportJson: () => void;
  onExportJsonResume: () => void;
  onExportYaml: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.header");
  const tSidebar = useTranslations("editor.sidebar");
  return (
    <div className="hidden lg:inline-flex items-center gap-0.5 rounded-xl border border-border/80 bg-muted/55 p-0.5 shadow-2xs">
      <TemplatePicker />
      <span className="h-4 w-px bg-border/80" />
      <ResumeSettingsDialog />
      <VersionHistory
        resumeId={resumeId}
        trigger={
          <Button variant="ghost" size="sm" className="civy-press text-muted-foreground hover:text-foreground hover:bg-card">
            <History className="size-4" />
            <span>{tSidebar("versionHistory")}</span>
          </Button>
        }
      />
      <SectionGuide />
      <BlindBrandExportButton />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={t("moreToolsAria")} className="civy-press text-muted-foreground hover:bg-card">
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <EditorExportMenuItems
            onExportDocx={onExportDocx}
            onExportJson={onExportJson}
            onExportJsonResume={onExportJsonResume}
            onExportYaml={onExportYaml}
            onFillSample={onFillSample}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function UndoRedoButtons(): React.JSX.Element {
  const t = useTranslations("editor.header");
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);

  return (
    <div className="hidden md:flex items-center gap-0.5 ps-1 border-s border-border">
      <Button variant="ghost" size="icon-xs" disabled={!canUndo} onClick={undo} aria-label={t("undoAria")} title={t("undoTitle")} className="civy-press text-muted-foreground hover:text-foreground">
        <Undo2 className="size-3.5" />
      </Button>
      <Button variant="ghost" size="icon-xs" disabled={!canRedo} onClick={redo} aria-label={t("redoAria")} title={t("redoTitle")} className="civy-press text-muted-foreground hover:text-foreground">
        <Redo2 className="size-3.5" />
      </Button>
    </div>
  );
}

function MobileCompactTools({
  onExportDocx,
  onExportJson,
  onExportJsonResume,
  onExportYaml,
  onFillSample,
}: {
  onExportDocx: () => void;
  onExportJson: () => void;
  onExportJsonResume: () => void;
  onExportYaml: () => void;
  onFillSample: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.header");
  return (
    <div className="flex lg:hidden items-center gap-0.5">
      <TemplatePicker iconOnly />
      <ResumeSettingsDialog iconOnly />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={t("moreOptionsAria")} className="text-muted-foreground">
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <EditorExportMenuItems
            onExportDocx={onExportDocx}
            onExportJson={onExportJson}
            onExportJsonResume={onExportJsonResume}
            onExportYaml={onExportYaml}
            onFillSample={onFillSample}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function buildExportHandlers(
  resume: ReturnType<typeof useResumeStore.getState>["resume"],
  docxExportError: string,
): {
  onExportDocx: () => void;
  onExportJson: () => void;
  onExportJsonResume: () => void;
  onExportYaml: () => void;
} {
  const base = sanitizePdfFilename(resume.personal.fullName, resume.title).replace(/\.pdf$/i, "");
  return {
    onExportJson: () => { downloadTextFile(serializeResumeToJson(resume), `${base}.json`, "application/json"); },
    onExportJsonResume: () => { downloadTextFile(serializeResumeToJsonResume(resume), `${base}.resume.json`, "application/json"); },
    onExportYaml: () => { downloadTextFile(serializeResumeToYaml(resume), `${base}.yaml`, "application/yaml"); },
    onExportDocx: () => {
      void generateResumeDocxBlob(resume)
        .then((blob) => { downloadBlobFile(blob, `${base}.docx`); })
        .catch(() => { toastManager.add({ type: "error", title: docxExportError }); });
    },
  };
}

export function EditorHeader({
  resumeId,
  initialIsPublic,
  initialSlug,
  isMobile,
  mobilePane,
  onMobilePaneChange,
  isFormCollapsed,
  onToggleFormCollapsed,
  activeTab,
  onTabChange,
}: EditorHeaderProps): React.JSX.Element {
  const t = useTranslations("editor.header");
  const router = useRouter();
  const resume = useResumeStore((s) => s.resume);
  const setResume = useResumeStore((s) => s.setResume);
  const { saveNow, isDirty, saveStatus } = useSave();
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const exports = buildExportHandlers(resume, t("docxExportError"));

  const handleFillSample = (): void => {
    const sample = createJohnDoeResume(resume.metadata.template || "modern");
    setResume({
      ...resume,
      title: resume.title || t("sampleTitle"),
      personal: sample.personal ?? resume.personal,
      sections: sample.sections ?? resume.sections,
      metadata: { ...resume.metadata, ...sample.metadata },
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <>
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur-md px-2.5 sm:px-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <Button variant="ghost" size="icon-sm" aria-label={t("backToDashboardAria")} className="civy-press shrink-0" onClick={() => { if (isDirty) setLeaveConfirmOpen(true); else router.push("/dashboard"); }}>
            <ArrowLeft className="size-4 rtl:rotate-180" />
          </Button>
          {!isMobile ? (
            <Button variant="ghost" size="icon-sm" onClick={onToggleFormCollapsed} aria-label={isFormCollapsed ? t("showForm") : t("focusPreview")} title={isFormCollapsed ? t("showFormShortcut") : t("focusPreviewShortcut")} className="hidden md:inline-flex civy-press shrink-0 text-muted-foreground hover:text-foreground">
              {isFormCollapsed ? <PanelLeftOpen className="size-4 text-primary" /> : <PanelLeftClose className="size-4" />}
            </Button>
          ) : null}
          <span className="h-4 w-px bg-border shrink-0" />
          <EditableTitle title={resume.title} onSaveTitle={(nextTitle) => { setResume({ ...resume, title: nextTitle }); }} />
          <UndoRedoButtons />
          <SaveStatusButton status={saveStatus} onSave={() => { void saveNow(); }} />
          <div className="hidden md:flex pl-0.5">
            <ReadinessPill onSelectTarget={isFormCollapsed ? onToggleFormCollapsed : undefined} />
          </div>
          <div className="hidden sm:flex pl-1">
            <DocumentTabSwitcher activeTab={activeTab} onTabChange={onTabChange} />
          </div>
        </div>

        <EditorCenterTray resumeId={resumeId} onFillSample={handleFillSample} {...exports} />

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {isMobile && activeTab === "resume" ? <MobilePaneSwitcher mobilePane={mobilePane} onChange={onMobilePaneChange} /> : null}
          <MobileCompactTools onFillSample={handleFillSample} {...exports} />
          <ShareModal resumeId={resumeId} initialIsPublic={initialIsPublic} initialSlug={initialSlug} iconOnly={isMobile} />
          <DownloadButton variant="default" size="sm" />
          <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-border">
            <ThemeSwitcher />
            <UserNav />
          </div>
        </div>
      </header>

      <UnsavedLeaveDialog
        open={leaveConfirmOpen}
        onClose={() => { setLeaveConfirmOpen(false); }}
        onDiscard={() => { setLeaveConfirmOpen(false); router.push("/dashboard"); }}
        onSaveAndLeave={() => { setLeaveConfirmOpen(false); void saveNow().then(() => { router.push("/dashboard"); }); }}
      />
    </>
  );
}
