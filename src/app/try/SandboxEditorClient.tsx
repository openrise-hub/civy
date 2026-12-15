"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CloudUploadIcon, MoreHorizontal, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/menu";
import { toastManager } from "@/components/ui/toast";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { FormEditor } from "@/components/editor/FormEditor";
import { PreviewPanel } from "@/components/editor/PreviewPanel";
import { CoverLetterWorkspace } from "@/components/editor/CoverLetterWorkspace";
import { TemplatePicker } from "@/components/editor/TemplatePicker";
import { ResumeSettingsDialog } from "@/components/editor/ResumeSettingsDialog";
import { DownloadButton } from "@/components/editor/DownloadButton";
import { ReadinessPill } from "@/components/editor/ReadinessPill";
import {
  DocumentTabSwitcher,
  EditorExportMenuItems,
  MobilePaneSwitcher,
  type EditorDocumentTab,
} from "@/components/editor/EditorHeaderParts";
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { SaveProvider } from "@/contexts/SaveContext";
import { useResumeStore } from "@/stores/useResumeStore";
import { useIsMobile } from "@/hooks/use-mobile";
import { DEFAULT_TEMPLATE } from "@/constants/limits";
import { createJohnDoeResume } from "@/lib/sample-data";
import { clearSandboxResume, loadSandboxResume, saveSandboxResume } from "@/lib/sandbox";
import {
  downloadTextFile,
  serializeResumeToJson,
  serializeResumeToYaml,
} from "@/lib/resumes/import-export";
import { serializeResumeToJsonResume } from "@/lib/resumes/json-resume-export";
import { downloadBlobFile, generateResumeDocxBlob } from "@/lib/resumes/docx-export";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import type { Resume } from "@/types/resume";

function buildDefaultSandboxResume(defaultTitle: string): Resume {
  const sample = createJohnDoeResume(DEFAULT_TEMPLATE);
  return {
    id: "sandbox",
    userId: "",
    title: defaultTitle,
    isPublic: false,
    metadata: sample.metadata ?? {
      template: DEFAULT_TEMPLATE,
      showFooter: false,
      showTopNote: false,
      typography: { fontFamily: "Inter", fontSize: "md" },
      colors: { background: "#ffffff", text: "#1E293B", accents: ["#0B1215"] },
    },
    personal: sample.personal ?? { fullName: "", details: [] },
    sections: sample.sections ?? [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function SandboxCenterTools({
  onReset,
  onExportDocx,
  onExportJson,
  onExportJsonResume,
  onExportYaml,
}: {
  onReset: () => void;
  onExportDocx: () => void;
  onExportJson: () => void;
  onExportJsonResume: () => void;
  onExportYaml: () => void;
}): React.JSX.Element {
  const t = useTranslations("sandbox");

  return (
    <div className="hidden lg:inline-flex items-center gap-0.5 rounded-xl border border-border/80 bg-muted/55 p-0.5">
      <TemplatePicker />
      <span className="h-4 w-px bg-border/80" />
      <ResumeSettingsDialog />
      <Button variant="ghost" size="icon-sm" onClick={onReset} title={t("resetAria")} aria-label={t("resetAria")}>
        <RotateCcw className="size-3.5 text-muted-foreground" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={t("exportAria")}>
              <MoreHorizontal className="size-4 text-muted-foreground" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <EditorExportMenuItems
            onExportDocx={onExportDocx}
            onExportJson={onExportJson}
            onExportJsonResume={onExportJsonResume}
            onExportYaml={onExportYaml}
            onFillSample={onReset}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function SandboxHeader({
  isMobile,
  activeTab,
  mobilePane,
  onTabChange,
  onMobilePaneChange,
  onReset,
  onSaveToCloud,
  onExportDocx,
  onExportJson,
  onExportJsonResume,
  onExportYaml,
}: {
  isMobile: boolean;
  activeTab: EditorDocumentTab;
  mobilePane: "edit" | "preview";
  onTabChange: (tab: EditorDocumentTab) => void;
  onMobilePaneChange: (pane: "edit" | "preview") => void;
  onReset: () => void;
  onSaveToCloud: () => void;
  onExportDocx: () => void;
  onExportJson: () => void;
  onExportJsonResume: () => void;
  onExportYaml: () => void;
}): React.JSX.Element {
  const t = useTranslations("sandbox");
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);

  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 backdrop-blur-md px-2.5 sm:px-3">
      <div className="flex items-center gap-2 min-w-0">
        <Link href="/" className="inline-flex items-center shrink-0" aria-label={t("homeAria")}>
          <span className="inline-flex dark:hidden">
            <CivyHorizontalLockup mode="paper" markClassName="h-4 w-auto" textClassName="text-base" />
          </span>
          <span className="hidden dark:inline-flex">
            <CivyHorizontalLockup mode="ink" markClassName="h-4 w-auto" textClassName="text-base" />
          </span>
        </Link>
        <span className="hidden md:inline-flex items-center rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {t("browserDraft")}
        </span>
        <div className="hidden sm:flex items-center gap-0.5">
          <Button variant="ghost" size="icon-xs" disabled={!canUndo} onClick={undo} aria-label={t("undoAria")}>
            <Undo2 className="size-3.5" />
          </Button>
          <Button variant="ghost" size="icon-xs" disabled={!canRedo} onClick={redo} aria-label={t("redoAria")}>
            <Redo2 className="size-3.5" />
          </Button>
        </div>
        <div className="hidden lg:flex"><ReadinessPill /></div>
        <div className="hidden sm:flex">
          <DocumentTabSwitcher activeTab={activeTab} onTabChange={onTabChange} />
        </div>
      </div>

      <SandboxCenterTools
        onReset={onReset}
        onExportDocx={onExportDocx}
        onExportJson={onExportJson}
        onExportJsonResume={onExportJsonResume}
        onExportYaml={onExportYaml}
      />

      <div className="flex items-center gap-1.5 shrink-0">
        {isMobile && activeTab === "resume" ? (
          <MobilePaneSwitcher mobilePane={mobilePane} onChange={onMobilePaneChange} />
        ) : null}
        <DownloadButton variant="outline" size="sm" />
        <Button size="sm" onClick={onSaveToCloud}>
          <CloudUploadIcon className="size-4" />
          <span className="hidden sm:inline">{t("saveToCloud")}</span>
          <span className="sm:hidden">{t("saveShort")}</span>
        </Button>
        <div className="hidden sm:flex pl-1 border-l border-border">
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}

function SandboxWorkspaceBody({
  isMobile,
  activeTab,
  mobilePane,
  onSwitchToEdit,
}: {
  isMobile: boolean;
  activeTab: EditorDocumentTab;
  mobilePane: "edit" | "preview";
  onSwitchToEdit: () => void;
}): React.JSX.Element {
  if (activeTab === "cover-letter") return <CoverLetterWorkspace sandboxMode />;
  if (isMobile) {
    return mobilePane === "edit" ? <FormEditor /> : <PreviewPanel onSwitchToEdit={onSwitchToEdit} />;
  }
  return (
    <Group orientation="horizontal" style={{ height: "100%" }}>
      <Panel id="sandbox-form" defaultSize="40%" minSize="320px" maxSize="56%" className="min-w-0 overflow-hidden">
        <FormEditor />
      </Panel>
      <Separator className="group relative flex w-2 items-center justify-center bg-border/60 transition-colors hover:bg-primary/25 cursor-col-resize">
        <span className="h-8 w-0.5 rounded-full bg-muted-foreground/40 transition-colors group-hover:bg-primary" />
      </Separator>
      <Panel id="sandbox-preview" defaultSize="60%" minSize="44%" className="min-w-0 overflow-hidden">
        <PreviewPanel />
      </Panel>
    </Group>
  );
}

export function SandboxEditorClient(): React.JSX.Element {
  const t = useTranslations("sandbox");
  const router = useRouter();
  const isMobile = useIsMobile();
  const resume = useResumeStore((s) => s.resume);
  const hydrateResume = useResumeStore((s) => s.hydrateResume);
  const hydratedRef = useRef(false);
  const defaultTitle = t("defaultTitle");
  const [activeTab, setActiveTab] = useState<EditorDocumentTab>("resume");
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    hydrateResume(loadSandboxResume() ?? buildDefaultSandboxResume(defaultTitle));
    hydratedRef.current = true;
  }, [defaultTitle, hydrateResume]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = window.setTimeout(() => { saveSandboxResume(resume); }, 450);
    return () => { window.clearTimeout(timer); };
  }, [resume]);

  const baseName = sanitizePdfFilename(resume.personal.fullName, resume.title).replace(/\.pdf$/i, "");
  const handleReset = (): void => {
    clearSandboxResume();
    hydrateResume(buildDefaultSandboxResume(defaultTitle));
    toastManager.add({ type: "info", title: t("draftRestored") });
  };

  return (
    <SaveProvider
      saveNow={() => {
        saveSandboxResume(useResumeStore.getState().resume);
        return Promise.resolve();
      }}
      isDirty={false}
      saveStatus="saved"
      lastSavedAt={null}
    >
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-background">
        <SandboxHeader
          isMobile={isMobile}
          activeTab={activeTab}
          mobilePane={mobilePane}
          onTabChange={setActiveTab}
          onMobilePaneChange={setMobilePane}
          onReset={handleReset}
          onSaveToCloud={() => {
            saveSandboxResume(resume);
            router.push("/login?next=/dashboard?import=sandbox");
          }}
          onExportDocx={() => {
            void generateResumeDocxBlob(resume)
              .then((blob) => { downloadBlobFile(blob, `${baseName}.docx`); })
              .catch(() => { toastManager.add({ type: "error", title: t("docxExportError") }); });
          }}
          onExportJson={() => { downloadTextFile(serializeResumeToJson(resume), `${baseName}.json`, "application/json"); }}
          onExportJsonResume={() => { downloadTextFile(serializeResumeToJsonResume(resume), `${baseName}.resume.json`, "application/json"); }}
          onExportYaml={() => { downloadTextFile(serializeResumeToYaml(resume), `${baseName}.yaml`, "application/yaml"); }}
        />
        <div className="flex-1 min-h-0 overflow-hidden">
          <SandboxWorkspaceBody
            isMobile={isMobile}
            activeTab={activeTab}
            mobilePane={mobilePane}
            onSwitchToEdit={() => { setMobilePane("edit"); }}
          />
        </div>
      </div>
    </SaveProvider>
  );
}
