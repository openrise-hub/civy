"use client";

import type * as React from "react";
import { useEffect } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { EditorSidebar } from "@/components/editor/EditorSidebar";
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

export function EditorClient({ resumeId, initialData }: EditorClientProps): React.JSX.Element {
  const setResume = useResumeStore((state) => state.setResume);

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

  return (
    <SaveProvider saveNow={saveNow} isDirty={isDirty}>
      <SidebarProvider>
        <div className="flex h-dvh w-full overflow-hidden">
          <EditorSidebar />

          <SidebarInset className="flex-1 overflow-hidden">
            {isMobile ? (
              <FormEditor
                resumeId={resumeId}
                initialIsPublic={initialData.is_public}
                initialSlug={initialData.slug}
              />
            ) : (
              <Group orientation="horizontal" style={{ height: "100%" }}>
                <Panel id="form-editor" defaultSize="33%" minSize="25%" maxSize="50%">
                  <FormEditor
                    resumeId={resumeId}
                    initialIsPublic={initialData.is_public}
                    initialSlug={initialData.slug}
                  />
                </Panel>

                <Separator
                  style={{
                    width: "8px",
                    background: "var(--border)",
                    cursor: "col-resize",
                  }}
                />

                <Panel id="live-preview" defaultSize="67%" minSize="50%" maxSize="75%">
                  <PreviewPanel />
                </Panel>
              </Group>
            )}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </SaveProvider>
  );
}
