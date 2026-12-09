"use client";

import type * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Trash2, FileText, Copy, Pencil, MoreVertical, Folder as FolderIcon, EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toastManager } from "@/components/ui/toast";
import { formatRelativeTime } from "@/lib/resume-helpers";
import { deleteResume, duplicateResume } from "@/lib/resumes/actions";
import type { ResumeListItem } from "@/lib/resumes/queries";
import { assignResumeToFolder } from "@/lib/resumes/management-actions";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuGroup,
} from "@/components/ui/menu";
import type { Folder } from "@/lib/folders/actions";

interface ResumeListProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folders: Folder[];
  isSelectionMode: boolean;
  selectedResumes: Set<string>;
  setSelectedResumes: (selected: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
}

function ResumeRowMenu({
  resumeId,
  folders,
  isPending,
  onEdit,
  onDuplicate,
  onAssignFolder,
  onDelete,
}: {
  resumeId: string;
  folders: Folder[];
  isPending: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onAssignFolder: (folderId: string | null) => void;
  onDelete: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <>
      <Button size="icon-sm" variant="ghost" className="hidden sm:inline-flex" onClick={onEdit}>
        <Pencil className="size-4" />
      </Button>
      <Button size="icon-sm" variant="ghost" onClick={onDuplicate} disabled={isPending} className="hidden sm:inline-flex">
        <Copy className="size-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button size="icon-sm" variant="ghost" aria-label="More options">
              <MoreVertical className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48 z-50">
          <DropdownMenuItem onClick={onEdit}><Pencil className="mr-2 size-4" />{t("edit")}</DropdownMenuItem>
          <DropdownMenuItem onClick={onDuplicate}><Copy className="mr-2 size-4" />{t("duplicate")}</DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FolderIcon className="mr-2 size-4" />
              {t("moveToFolder") || "Move to Folder"}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => { onAssignFolder(null); }}>
                  {t("noFolder") || "No Folder"}
                </DropdownMenuItem>
                {folders.length > 0 ? <DropdownMenuSeparator /> : null}
                {folders.map((f) => (
                  <DropdownMenuItem key={`${resumeId}-${f.id}`} onClick={() => { onAssignFolder(f.id); }}>
                    {f.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2 className="mr-2 size-4" />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function SelectionCheckbox({ isSelected }: { isSelected: boolean }): React.JSX.Element {
  return (
    <div
      className={`flex size-5 shrink-0 items-center justify-center rounded border-2 transition-colors cursor-pointer ${
        isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40 bg-background"
      }`}
    >
      {isSelected ? (
        <svg className="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : null}
    </div>
  );
}

function ResumeRowInfo({
  resume,
  viewCount,
  isSelectionMode,
}: {
  resume: ResumeListItem;
  viewCount: number;
  isSelectionMode: boolean;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2">
        <Link
          href={isSelectionMode ? "#" : `/editor/${resume.id}`}
          className={`truncate text-base font-semibold hover:underline outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 -ml-1 ${isSelectionMode ? "pointer-events-none" : ""}`}
        >
          {resume.title || t("untitled")}
        </Link>
        {resume.folders ? <Badge variant="secondary" className="font-normal">{resume.folders.name}</Badge> : null}
      </div>
      <div className="text-sm text-muted-foreground mt-0.5">
        {t("editedAgo", { time: formatRelativeTime(resume.updated_at) })}
        {resume.is_public && viewCount > 0 ? (
          <span className="ml-2 inline-flex items-center gap-1">
            <EyeIcon className="size-3" />
            {viewCount.toLocaleString()}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function ResumeListRow({
  resume,
  isLast,
  viewCount,
  folders,
  isSelectionMode,
  isSelected,
  isPending,
  onToggleSelect,
  onEdit,
  onDuplicate,
  onAssignFolder,
  onDelete,
}: {
  resume: ResumeListItem;
  isLast: boolean;
  viewCount: number;
  folders: Folder[];
  isSelectionMode: boolean;
  isSelected: boolean;
  isPending: boolean;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onAssignFolder: (folderId: string | null) => void;
  onDelete: () => void;
}): React.JSX.Element {
  const rowHighlight = isSelectionMode && isSelected ? "bg-primary/5 hover:bg-primary/10" : "";

  return (
    <div
      className={`group relative flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 ${isLast ? "" : "border-b"} ${rowHighlight}`}
      onClick={isSelectionMode ? onToggleSelect : undefined}
    >
      {isSelectionMode ? <SelectionCheckbox isSelected={isSelected} /> : null}
      <div className="hidden sm:flex size-10 flex-shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <FileText className="size-5" />
      </div>
      <ResumeRowInfo resume={resume} viewCount={viewCount} isSelectionMode={isSelectionMode} />
      <div className="flex shrink-0 items-center gap-2">
        {!isSelectionMode ? (
          <ResumeRowMenu
            resumeId={resume.id}
            folders={folders}
            isPending={isPending}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onAssignFolder={onAssignFolder}
            onDelete={onDelete}
          />
        ) : null}
      </div>
    </div>
  );
}

export function ResumeList({
  resumes,
  viewCounts,
  folders,
  isSelectionMode,
  selectedResumes,
  setSelectedResumes,
}: ResumeListProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const runAction = (action: () => Promise<{ error?: string }>, successTitle: string): void => {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      toastManager.add({ type: "success", title: successTitle });
      router.refresh();
    });
  };

  const toggleSelect = (id: string): void => {
    setSelectedResumes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden">
      {resumes.map((resume, index) => (
        <ResumeListRow
          key={resume.id}
          resume={resume}
          isLast={index === resumes.length - 1}
          viewCount={viewCounts[resume.id] ?? 0}
          folders={folders}
          isSelectionMode={isSelectionMode}
          isSelected={selectedResumes.has(resume.id)}
          isPending={isPending}
          onToggleSelect={() => { toggleSelect(resume.id); }}
          onEdit={() => { router.push(`/editor/${resume.id}`); }}
          onDuplicate={() => { runAction(() => duplicateResume(resume.id), t("duplicateSuccess") || "Duplicated"); }}
          onAssignFolder={(folderId) => { runAction(() => assignResumeToFolder(resume.id, folderId), "Moved to folder"); }}
          onDelete={() => {
            if (!window.confirm(t("confirmDelete"))) return;
            runAction(() => deleteResume(resume.id), t("deleteSuccess") || "Deleted");
          }}
        />
      ))}
    </div>
  );
}
