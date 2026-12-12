"use client";

import type * as React from "react";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, Upload } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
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
import { toastManager } from "@/components/ui/toast";
import {
  parseImportedResumeFile,
  type ImportedResumeDraft,
} from "@/lib/resumes/import-export";
import { importResumeAction } from "@/lib/resumes/workspace-actions";

const ACCEPT_ATTR = ".pdf,.yaml,.yml,.json,.csv,application/pdf,application/json,text/csv,application/x-yaml,text/yaml";
const FORMAT_BADGES = ["PDF", "YAML", "JSON", "CSV"];

interface ImportResumeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLimitReached?: () => void;
}

async function parseFileToDraft(
  file: File,
): Promise<{ ok: true; draft: ImportedResumeDraft } | { ok: false; error: string }> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    if (file.size > 5 * 1024 * 1024) return { ok: false, error: "PDF file must be under 5 MB" };
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/resumes/import-pdf", { method: "POST", body: formData });
    const body = (await res.json()) as { draft?: ImportedResumeDraft; error?: string };
    if (!res.ok || !body.draft) return { ok: false, error: body.error ?? "Failed to read PDF file" };
    return { ok: true, draft: body.draft };
  }

  if (file.size > 1_000_000) return { ok: false, error: "File must be under 1 MB" };
  const text = await file.text();
  return parseImportedResumeFile({ filename: file.name, text });
}

function ImportDropzone({
  parsing,
  dragging,
  onDraggingChange,
  onClickBrowse,
  onDropFile,
}: {
  parsing: boolean;
  dragging: boolean;
  onDraggingChange: (val: boolean) => void;
  onClickBrowse: () => void;
  onDropFile: (file: File | undefined) => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClickBrowse}
      onDragOver={(e) => { e.preventDefault(); onDraggingChange(true); }}
      onDragLeave={() => { onDraggingChange(false); }}
      onDrop={(e) => {
        e.preventDefault();
        onDraggingChange(false);
        onDropFile(e.dataTransfer.files[0]);
      }}
      disabled={parsing}
      className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
        dragging
          ? "border-primary bg-primary/5"
          : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50"
      }`}
    >
      {parsing ? (
        <ThinkingOrb state="searching" size={20} aria-label="Reading file" />
      ) : (
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary">
          <Upload className="size-4" />
        </div>
      )}
      <p className="text-sm font-medium text-foreground">
        {parsing ? "Reading your file..." : "Drop a file here, or click to browse"}
      </p>
      <div className="mt-3 flex items-center gap-1.5">
        {FORMAT_BADGES.map((fmt) => (
          <span
            key={fmt}
            className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
          >
            {fmt}
          </span>
        ))}
      </div>
    </button>
  );
}

function DraftPreviewCard({
  draft,
  title,
  onTitleChange,
  onReset,
}: {
  draft: ImportedResumeDraft;
  title: string;
  onTitleChange: (next: string) => void;
  onReset: () => void;
}): React.JSX.Element {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            <span>Ready to import</span>
          </div>
          <Button type="button" size="xs" variant="ghost" onClick={onReset}>
            Choose another file
          </Button>
        </div>
        <div className="text-xs text-muted-foreground space-y-0.5">
          {draft.data.personal.fullName ? (
            <p>Name: <span className="font-medium text-foreground">{draft.data.personal.fullName}</span></p>
          ) : null}
          <p>
            Sections detected:{" "}
            <span className="font-medium text-foreground">{draft.data.sections.length}</span>
            {draft.data.sections.length > 0
              ? ` (${draft.data.sections.map((s) => s.title).slice(0, 4).join(", ")})`
              : ""}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="import-resume-title" className="text-xs font-medium text-muted-foreground">
          Resume title
        </label>
        <Input
          id="import-resume-title"
          value={title}
          onChange={(e) => { onTitleChange(e.target.value); }}
          maxLength={100}
          placeholder="My Imported Resume"
        />
      </div>
    </div>
  );
}

export function ImportResumeDialog({
  open,
  onOpenChange,
  onLimitReached,
}: ImportResumeDialogProps): React.JSX.Element {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ImportedResumeDraft | null>(null);
  const [title, setTitle] = useState("");
  const [isSubmitting, startTransition] = useTransition();

  const reset = (): void => { setDraft(null); setTitle(""); setError(null); setDragging(false); };
  const handleOpenChange = (next: boolean): void => { if (!next) reset(); onOpenChange(next); };

  const handleFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    setError(null);
    setParsing(true);
    try {
      const outcome = await parseFileToDraft(file);
      if (!outcome.ok) { setError(outcome.error); return; }
      setDraft(outcome.draft);
      setTitle(outcome.draft.title);
    } catch {
      setError("Could not read file");
    } finally {
      setParsing(false);
    }
  };

  const handleImport = (): void => {
    if (!draft || isSubmitting) return;
    startTransition(async () => {
      const result = await importResumeAction({ title: title.trim() || draft.title, data: draft.data });
      if (!result.ok) {
        if (result.code === "LIMIT_REACHED") { handleOpenChange(false); onLimitReached?.(); return; }
        setError(result.error);
        return;
      }
      toastManager.add({ type: "success", title: "Resume imported" });
      handleOpenChange(false);
      router.push(`/editor/${result.id}`);
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Import resume</DialogTitle>
          <DialogDescription>Bring in an existing PDF, YAML (Civy or RenderCV), JSON Resume, or CSV file.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            className="sr-only"
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void handleFile(file); }}
          />
          {!draft ? (
            <ImportDropzone
              parsing={parsing}
              dragging={dragging}
              onDraggingChange={setDragging}
              onClickBrowse={() => { inputRef.current?.click(); }}
              onDropFile={(f) => { void handleFile(f); }}
            />
          ) : (
            <DraftPreviewCard draft={draft} title={title} onTitleChange={setTitle} onReset={reset} />
          )}
          {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => { handleOpenChange(false); }} disabled={isSubmitting}>Cancel</Button>
            {draft ? (
              <Button onClick={handleImport} disabled={isSubmitting}>
                {isSubmitting ? <ThinkingOrb state="working" size={20} aria-label="Importing" /> : <FileUp className="size-4" />}
                <span>{isSubmitting ? "Importing..." : "Open in editor"}</span>
              </Button>
            ) : null}
          </div>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}
