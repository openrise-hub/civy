"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { FormEditor } from "@/components/editor/FormEditor";
import { PreviewPanel } from "@/components/editor/PreviewPanel";
import { useResumeStore } from "@/stores/useResumeStore";
import { useAutoSave } from "@/hooks/useAutoSave";
import { useIsMobile } from "@/hooks/use-mobile";
import { SaveProvider } from "@/contexts/SaveContext";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";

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

function EditorWorkspace({
  isMobile,
  mobilePane,
}: {
  isMobile: boolean;
  mobilePane: "edit" | "preview";
}): React.JSX.Element {
  if (isMobile) {
    return mobilePane === "edit" ? <FormEditor /> : <PreviewPanel />;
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
  const setResume = useResumeStore((state) => state.setResume);
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    setResume(
      hydrateResumeFromRecord({
        id: initialData.id,
        title: initialData.title,
        isPublic: initialData.is_public,
        data: initialData.data,
        migrateLegacy: true,
      }),
    );
  }, [initialData, setResume]);

  const { saveNow, isDirty } = useAutoSave(resumeId);
  const isMobile = useIsMobile();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [saveNow]);

  return (
    <SaveProvider saveNow={saveNow} isDirty={isDirty}>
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
          <EditorWorkspace isMobile={isMobile} mobilePane={mobilePane} />
        </div>
      </div>
    </SaveProvider>
  );
}
