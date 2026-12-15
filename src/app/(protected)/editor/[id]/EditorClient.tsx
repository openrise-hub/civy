"use client";

import type * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  FileCode2,
  FileJson2,
  FileText,
  Mail,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Redo2,
  Save,
  Sun,
  Undo2,
} from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { EditorHeader, type EditorDocumentTab } from "@/components/editor/EditorHeader";
import { FormEditor } from "@/components/editor/FormEditor";
import { PreviewPanel } from "@/components/editor/PreviewPanel";
import { CoverLetterWorkspace } from "@/components/editor/CoverLetterWorkspace";
import { CommandPalette, type CommandItem } from "@/components/app/CommandPalette";
import { useToggleTheme } from "@/components/app/ThemeSwitcher";
import { useResumeStore } from "@/stores/useResumeStore";
import { useAutoSave } from "@/hooks/useAutoSave";
import { useIsMobile } from "@/hooks/use-mobile";
import { SaveProvider } from "@/contexts/SaveContext";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import {
  downloadTextFile,
  serializeResumeToJson,
  serializeResumeToYaml,
} from "@/lib/resumes/import-export";
import { serializeResumeToJsonResume } from "@/lib/resumes/json-resume-export";
import { downloadBlobFile, generateResumeDocxBlob } from "@/lib/resumes/docx-export";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";

interface EditorClientProps {
  resumeId: string;
  initialData: {
    id: string;
    title: string;
    data: Record<string, unknown>;
    is_public: boolean;
    slug: string | null;
  };
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function useEditorShortcuts(saveNow: () => Promise<void>, onToggleCollapse: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void saveNow();
        return;
      }
      if (key === "\\") {
        event.preventDefault();
        onToggleCollapse();
        return;
      }
      if (isEditableTarget(event.target)) return;
      if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        useResumeStore.getState().redo();
      } else if (key === "z") {
        event.preventDefault();
        useResumeStore.getState().undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [saveNow, onToggleCollapse]);
}

function useEditorCommands(
  saveNow: () => Promise<void>,
  isFormCollapsed: boolean,
  onToggleCollapse: () => void,
  activeTab: EditorDocumentTab,
  onTabChange: (tab: EditorDocumentTab) => void,
): CommandItem[] {
  const t = useTranslations("editor.commands");
  const router = useRouter();
  const { isDark, toggleTheme } = useToggleTheme();

  return useMemo<CommandItem[]>(() => [
    { id: "save", label: t("saveResume"), group: t("groupDocument"), shortcut: "Ctrl+S", icon: Save, onSelect: () => { void saveNow(); } },
    {
      id: "toggle-cover-letter",
      label: activeTab === "resume" ? t("switchCoverLetter") : t("switchResume"),
      group: t("groupDocument"),
      keywords: "cover letter companion",
      icon: Mail,
      onSelect: () => { onTabChange(activeTab === "resume" ? "cover-letter" : "resume"); },
    },
    {
      id: "toggle-pane",
      label: isFormCollapsed ? t("showForm") : t("focusPreview"),
      group: t("groupView"),
      shortcut: "Ctrl+\\",
      icon: isFormCollapsed ? PanelLeftOpen : PanelLeftClose,
      onSelect: onToggleCollapse,
    },
    { id: "undo", label: t("undo"), group: t("groupEdit"), shortcut: "Ctrl+Z", icon: Undo2, onSelect: () => { useResumeStore.getState().undo(); } },
    { id: "redo", label: t("redo"), group: t("groupEdit"), shortcut: "Ctrl+Shift+Z", icon: Redo2, onSelect: () => { useResumeStore.getState().redo(); } },
    {
      id: "export-docx",
      label: t("exportDocx"),
      group: t("groupExport"),
      keywords: "download word docx",
      icon: FileText,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        void generateResumeDocxBlob(r).then((blob) => { downloadBlobFile(blob, `${base}.docx`); });
      },
    },
    {
      id: "export-json",
      label: t("exportJson"),
      group: t("groupExport"),
      keywords: "download json backup",
      icon: FileJson2,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        downloadTextFile(serializeResumeToJson(r), `${base}.json`, "application/json");
      },
    },
    {
      id: "export-json-resume",
      label: t("exportJsonResume"),
      group: t("groupExport"),
      keywords: "jsonresume schema",
      icon: FileJson2,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        downloadTextFile(serializeResumeToJsonResume(r), `${base}.resume.json`, "application/json");
      },
    },
    {
      id: "export-yaml",
      label: t("exportYaml"),
      group: t("groupExport"),
      keywords: "download yaml yml backup",
      icon: FileCode2,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        downloadTextFile(serializeResumeToYaml(r), `${base}.yaml`, "application/yaml");
      },
    },
    { id: "dashboard", label: t("backToResumes"), group: t("groupNavigate"), icon: ArrowLeft, onSelect: () => { router.push("/dashboard"); } },
    {
      id: "theme",
      label: isDark ? t("lightMode") : t("darkMode"),
      group: t("groupAppearance"),
      icon: isDark ? Sun : Moon,
      onSelect: toggleTheme,
    },
  ], [activeTab, isDark, isFormCollapsed, onTabChange, onToggleCollapse, router, saveNow, t, toggleTheme]);
}

function EditorWorkspace({
  resumeId,
  isMobile,
  mobilePane,
  isFormCollapsed,
  onSwitchToEdit,
  onExpandForm,
}: {
  resumeId: string;
  isMobile: boolean;
  mobilePane: "edit" | "preview";
  isFormCollapsed: boolean;
  onSwitchToEdit: () => void;
  onExpandForm: () => void;
}): React.JSX.Element {
  if (isMobile) {
    return mobilePane === "edit" ? (
      <FormEditor enableSavedProfile currentResumeId={resumeId} />
    ) : (
      <PreviewPanel onSwitchToEdit={onSwitchToEdit} />
    );
  }

  if (isFormCollapsed) {
    return <PreviewPanel onSwitchToEdit={onExpandForm} />;
  }

  return (
    <Group orientation="horizontal" style={{ height: "100%" }}>
      <Panel id="form-editor" defaultSize="40%" minSize="320px" maxSize="56%" className="min-w-0 overflow-hidden">
        <FormEditor enableSavedProfile currentResumeId={resumeId} />
      </Panel>
      <Separator className="group relative flex w-2 items-center justify-center bg-border/60 transition-colors hover:bg-primary/25 active:bg-primary/35 cursor-col-resize">
        <span className="h-8 w-0.5 rounded-full bg-muted-foreground/40 transition-colors group-hover:bg-primary" />
      </Separator>
      <Panel id="live-preview" defaultSize="60%" minSize="44%" className="min-w-0 overflow-hidden">
        <PreviewPanel />
      </Panel>
    </Group>
  );
}

export function EditorClient({ resumeId, initialData }: EditorClientProps): React.JSX.Element {
  const tCommands = useTranslations("editor.commands");
  const hydrateResume = useResumeStore((state) => state.hydrateResume);
  const [activeTab, setActiveTab] = useState<EditorDocumentTab>("resume");
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [isFormCollapsed, setIsFormCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    hydrateResume(
      hydrateResumeFromRecord({
        id: initialData.id,
        title: initialData.title,
        isPublic: initialData.is_public,
        data: initialData.data,
        migrateLegacy: true,
      }),
    );
  }, [initialData, hydrateResume]);

  const { saveNow, isDirty, saveStatus, lastSavedAt } = useAutoSave(resumeId);
  const isMobile = useIsMobile();
  const toggleCollapse = useCallback((): void => { setIsFormCollapsed((prev) => !prev); }, []);
  useEditorShortcuts(saveNow, toggleCollapse);
  const commandItems = useEditorCommands(saveNow, isFormCollapsed, toggleCollapse, activeTab, setActiveTab);

  return (
    <SaveProvider saveNow={saveNow} isDirty={isDirty} saveStatus={saveStatus} lastSavedAt={lastSavedAt}>
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-background civy-view-enter">
        <EditorHeader
          resumeId={resumeId}
          initialIsPublic={initialData.is_public}
          initialSlug={initialData.slug}
          isMobile={isMobile}
          mobilePane={mobilePane}
          onMobilePaneChange={setMobilePane}
          isFormCollapsed={isFormCollapsed}
          onToggleFormCollapsed={toggleCollapse}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        <div className="flex-1 min-h-0 overflow-hidden">
          {activeTab === "cover-letter" ? (
            <CoverLetterWorkspace />
          ) : (
            <EditorWorkspace
              resumeId={resumeId}
              isMobile={isMobile}
              mobilePane={mobilePane}
              isFormCollapsed={isFormCollapsed}
              onSwitchToEdit={() => { setMobilePane("edit"); }}
              onExpandForm={() => { setIsFormCollapsed(false); }}
            />
          )}
        </div>
      </div>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={commandItems}
        placeholder={tCommands("placeholder")}
      />
    </SaveProvider>
  );
}
