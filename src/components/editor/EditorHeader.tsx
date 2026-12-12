"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Check,
  Eye,
  History,
  MoreHorizontal,
  Pencil,
  PenLine,
  Save,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { TemplatePicker } from "@/components/editor/TemplatePicker";
import { ResumeSettingsDialog } from "@/components/editor/ResumeSettingsDialog";
import { VersionHistory } from "@/components/editor/VersionHistory";
import { SectionGuide } from "@/components/editor/SectionGuide";
import { ShareModal } from "@/components/editor/ShareModal";
import { DownloadButton } from "@/components/editor/DownloadButton";
import { ThemeSwitcher } from "@/components/app/ThemeSwitcher";
import { UserNav } from "@/components/UserNav";
import { useResumeStore } from "@/stores/useResumeStore";
import { useSave } from "@/contexts/SaveContext";
import { createJohnDoeResume } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

interface EditorHeaderProps {
  resumeId: string;
  initialIsPublic: boolean;
  initialSlug: string | null;
  isMobile: boolean;
  mobilePane: "edit" | "preview";
  onMobilePaneChange: (pane: "edit" | "preview") => void;
}

function EditableTitle({
  title,
  onSaveTitle,
}: {
  title: string;
  onSaveTitle: (nextTitle: string) => void;
}): React.JSX.Element {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = (): void => {
    const trimmed = draft.trim();
    if (trimmed) onSaveTitle(trimmed);
    setEditing(false);
  };

  if (editing) {
    return (
      <Input
        ref={inputRef}
        value={draft}
        onChange={(e) => { setDraft(e.target.value); }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") setEditing(false);
        }}
        maxLength={100}
        className="h-7 w-44 sm:w-56 text-sm font-semibold"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(title);
        setEditing(true);
      }}
      className="group flex items-center gap-1.5 min-w-0 max-w-44 sm:max-w-64 rounded-md px-1.5 py-1 text-left font-display text-sm font-semibold tracking-tight text-foreground hover:bg-muted transition-colors"
    >
      <span className="truncate">{title || "Untitled Resume"}</span>
      <Pencil className="size-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
    </button>
  );
}

function UnsavedLeaveDialog({
  open,
  onClose,
  onDiscard,
  onSaveAndLeave,
}: {
  open: boolean;
  onClose: () => void;
  onDiscard: () => void;
  onSaveAndLeave: () => void;
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogDescription>You have unsaved changes. What would you like to do?</DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="outline" onClick={onDiscard}>Discard</Button>
          <Button onClick={onSaveAndLeave}>Save &amp; leave</Button>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}

function MobilePaneSwitcher({
  mobilePane,
  onChange,
}: {
  mobilePane: "edit" | "preview";
  onChange: (pane: "edit" | "preview") => void;
}): React.JSX.Element {
  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5">
      <button
        type="button"
        onClick={() => { onChange("edit"); }}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          mobilePane === "edit"
            ? "bg-card text-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <PenLine className="size-3" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => { onChange("preview"); }}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
          mobilePane === "preview"
            ? "bg-card text-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Eye className="size-3" />
        Preview
      </button>
    </div>
  );
}

function EditorCenterTools({
  resumeId,
  onFillSample,
}: {
  resumeId: string;
  onFillSample: () => void;
}): React.JSX.Element {
  const tSidebar = useTranslations("editor.sidebar");
  return (
    <div className="hidden lg:flex items-center gap-0.5">
      <TemplatePicker />
      <ResumeSettingsDialog />
      <VersionHistory
        resumeId={resumeId}
        trigger={
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            <History className="size-4" />
            <span>{tSidebar("versionHistory")}</span>
          </Button>
        }
      />
      <SectionGuide />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label="More editor tools" className="text-muted-foreground">
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onFillSample}>
            <Wand2 className="mr-2 size-4" />
            {tSidebar("autoPopulate")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function EditorHeader({
  resumeId,
  initialIsPublic,
  initialSlug,
  isMobile,
  mobilePane,
  onMobilePaneChange,
}: EditorHeaderProps): React.JSX.Element {
  const router = useRouter();
  const resume = useResumeStore((s) => s.resume);
  const setResume = useResumeStore((s) => s.setResume);
  const { saveNow, isDirty } = useSave();
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const handleFillSample = (): void => {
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
    <>
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Back to dashboard"
            onClick={() => {
              if (isDirty) setLeaveConfirmOpen(true);
              else router.push("/dashboard");
            }}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <span className="h-4 w-px bg-border" />
          <EditableTitle
            title={resume.title}
            onSaveTitle={(nextTitle) => { setResume({ ...resume, title: nextTitle }); }}
          />
          <Button
            variant="ghost"
            size="xs"
            onClick={() => { void saveNow(); }}
            className="hidden sm:inline-flex text-xs text-muted-foreground hover:text-foreground"
            title="Save (Ctrl+S)"
          >
            {isDirty ? <Save className="size-3.5 text-primary" /> : <Check className="size-3.5 text-primary" />}
            <span>{isDirty ? "Save" : "Saved"}</span>
          </Button>
        </div>

        <EditorCenterTools resumeId={resumeId} onFillSample={handleFillSample} />

        <div className="flex items-center gap-1.5 shrink-0">
          {isMobile ? <MobilePaneSwitcher mobilePane={mobilePane} onChange={onMobilePaneChange} /> : null}
          <div className="flex lg:hidden items-center gap-0.5">
            <TemplatePicker iconOnly />
            <ResumeSettingsDialog iconOnly />
          </div>
          <ShareModal
            resumeId={resumeId}
            initialIsPublic={initialIsPublic}
            initialSlug={initialSlug}
            iconOnly={isMobile}
          />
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
        onSaveAndLeave={() => {
          setLeaveConfirmOpen(false);
          void saveNow().then(() => { router.push("/dashboard"); });
        }}
      />
    </>
  );
}
