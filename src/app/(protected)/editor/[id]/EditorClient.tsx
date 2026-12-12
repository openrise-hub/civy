"use client";

import type * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileCode2,
  FileJson2,
  Moon,
  Redo2,
  Save,
  Sun,
  Undo2,
} from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { FormEditor } from "@/components/editor/FormEditor";
import { PreviewPanel } from "@/components/editor/PreviewPanel";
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

function useEditorShortcuts(saveNow: () => Promise<void>): void {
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
      if (isEditableTarget(event.target)) return;
      if (key === "z" && event.shiftKey) {
        event.preventDefault();
        useResumeStore.getState().redo();
      } else if (key === "z") {
        event.preventDefault();
        useResumeStore.getState().undo();
      } else if (key === "y") {
        event.preventDefault();
        useResumeStore.getState().redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [saveNow]);
}

function useEditorCommands(saveNow: () => Promise<void>): CommandItem[] {
  const router = useRouter();
  const { isDark, toggleTheme } = useToggleTheme();

  return useMemo<CommandItem[]>(() => [
    { id: "save", label: "Save resume", group: "Document", shortcut: "Ctrl+S", icon: Save, onSelect: () => { void saveNow(); } },
    { id: "undo", label: "Undo last edit", group: "Edit", shortcut: "Ctrl+Z", icon: Undo2, onSelect: () => { useResumeStore.getState().undo(); } },
    { id: "redo", label: "Redo edit", group: "Edit", shortcut: "Ctrl+Shift+Z", icon: Redo2, onSelect: () => { useResumeStore.getState().redo(); } },
    {
      id: "export-json",
      label: "Export resume as JSON",
      group: "Export",
      keywords: "download json backup",
      icon: FileJson2,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        downloadTextFile(serializeResumeToJson(r), `${base}.json`, "application/json");
      },
    },
    {
      id: "export-yaml",
      label: "Export resume as YAML",
      group: "Export",
      keywords: "download yaml yml backup",
      icon: FileCode2,
      onSelect: () => {
        const r = useResumeStore.getState().resume;
        const base = sanitizePdfFilename(r.personal.fullName, r.title).replace(/\.pdf$/i, "");
        downloadTextFile(serializeResumeToYaml(r), `${base}.yaml`, "application/yaml");
      },
    },
    { id: "dashboard", label: "Back to My Resumes", group: "Navigate", icon: ArrowLeft, onSelect: () => { router.push("/dashboard"); } },
    {
      id: "theme",
      label: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
      group: "Appearance",
      icon: isDark ? Sun : Moon,
      onSelect: toggleTheme,
    },
  ], [isDark, router, saveNow, toggleTheme]);
}

function EditorWorkspace({
  isMobile,
  mobilePane,
  onSwitchToEdit,
}: {
  isMobile: boolean;
  mobilePane: "edit" | "preview";
  onSwitchToEdit: () => void;
}): React.JSX.Element {
  if (isMobile) {
    return mobilePane === "edit" ? <FormEditor /> : <PreviewPanel onSwitchToEdit={onSwitchToEdit} />;
  }

  return (
    <Group orientation="horizontal" style={{ height: "100%" }}>
      <Panel id="form-editor" defaultSize="42%" minSize="28%" maxSize="58%">
        <FormEditor />
      </Panel>
      <Separator className="w-[3px] bg-border hover:bg-primary/60 active:bg-primary transition-colors cursor-col-resize" />
      <Panel id="live-preview" defaultSize="58%" minSize="42%" maxSize="72%">
        <PreviewPanel />
      </Panel>
    </Group>
  );
}

export function EditorClient({ resumeId, initialData }: EditorClientProps): React.JSX.Element {
  const hydrateResume = useResumeStore((state) => state.hydrateResume);
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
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
  useEditorShortcuts(saveNow);
  const commandItems = useEditorCommands(saveNow);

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
        />

        <div className="flex-1 min-h-0 overflow-hidden">
          <EditorWorkspace
            isMobile={isMobile}
            mobilePane={mobilePane}
            onSwitchToEdit={() => { setMobilePane("edit"); }}
          />
        </div>
      </div>
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={commandItems}
        placeholder="Editor commands..."
      />
    </SaveProvider>
  );
}
