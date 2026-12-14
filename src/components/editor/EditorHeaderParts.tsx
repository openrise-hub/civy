"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Check,
  Eye,
  FileCode2,
  FileJson2,
  FilePlus2,
  FileText,
  Loader2,
  Pencil,
  PenLine,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/menu";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SaveStatus } from "@/contexts/SaveContext";
import { cn } from "@/lib/utils";

export function EditableTitle({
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

export function UnsavedLeaveDialog({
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

export function MobilePaneSwitcher({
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

export function SaveStatusButton({
  status,
  onSave,
}: {
  status: SaveStatus;
  onSave: () => void;
}): React.JSX.Element {
  if (status === "saving") {
    return (
      <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin text-primary" />
        <span>Saving...</span>
      </span>
    );
  }
  if (status === "error") {
    return (
      <Button
        variant="ghost"
        size="xs"
        onClick={onSave}
        className="hidden sm:inline-flex text-xs text-destructive hover:text-destructive"
        title="Retry save (Ctrl+S)"
      >
        <AlertCircle className="size-3.5" />
        <span>Retry save</span>
      </Button>
    );
  }
  const dirty = status === "dirty";
  return (
    <Button
      variant="ghost"
      size="xs"
      onClick={onSave}
      className="hidden sm:inline-flex text-xs text-muted-foreground hover:text-foreground"
      title="Save (Ctrl+S)"
    >
      {dirty ? <Save className="size-3.5 text-primary" /> : <Check className="size-3.5 text-primary" />}
      <span>{dirty ? "Save" : "Saved"}</span>
    </Button>
  );
}

export type EditorDocumentTab = "resume" | "cover-letter";

export function DocumentTabSwitcher({
  activeTab,
  onTabChange,
}: {
  activeTab: EditorDocumentTab;
  onTabChange: (tab: EditorDocumentTab) => void;
}): React.JSX.Element {
  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5 text-xs">
      <button
        type="button"
        onClick={() => { onTabChange("resume"); }}
        className={`rounded-md px-2 py-1 font-medium transition-colors ${
          activeTab === "resume"
            ? "bg-card text-foreground shadow-2xs"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Resume
      </button>
      <button
        type="button"
        onClick={() => { onTabChange("cover-letter"); }}
        className={`rounded-md px-2 py-1 font-medium transition-colors ${
          activeTab === "cover-letter"
            ? "bg-card text-foreground shadow-2xs"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        Cover Letter
      </button>
    </div>
  );
}

export function EditorExportMenuItems({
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
  const tSidebar = useTranslations("editor.sidebar");
  return (
    <>
      <DropdownMenuItem onClick={onExportDocx}>
        <FileText className="mr-2 size-4" />
        Export Word (.docx)
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onExportJson}>
        <FileJson2 className="mr-2 size-4" />
        Export JSON
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onExportJsonResume}>
        <FileJson2 className="mr-2 size-4" />
        Export JSON Resume
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onExportYaml}>
        <FileCode2 className="mr-2 size-4" />
        Export YAML
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onFillSample}>
        <FilePlus2 className="mr-2 size-4" />
        {tSidebar("autoPopulate")}
      </DropdownMenuItem>
    </>
  );
}
