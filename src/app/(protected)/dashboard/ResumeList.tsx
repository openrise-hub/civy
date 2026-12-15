"use client";

import type * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { Trash2, Copy, Pencil, MoreHorizontal, Folder as FolderIcon, EyeIcon, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { toastManager } from "@/components/ui/toast";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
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
    <div className="flex items-center gap-1">
      <Button size="xs" variant="outline" className="hidden sm:inline-flex" onClick={onEdit}>
        {t("edit")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button size="icon-xs" variant="ghost" disabled={isPending} aria-label={t("moreOptionsAria")}>
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48 z-50">
          <DropdownMenuItem onClick={onEdit}><Pencil className="me-2 size-4" />{t("edit")}</DropdownMenuItem>
          <DropdownMenuItem onClick={onDuplicate}><Copy className="me-2 size-4" />{t("duplicate")}</DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FolderIcon className="me-2 size-4" />
              {t("moveToFolder")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => { onAssignFolder(null); }}>
                  {t("noFolder")}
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
    </div>
  );
}

function SelectionCheckbox({ isSelected }: { isSelected: boolean }): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className={`flex size-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
        isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"
      }`}
    >
      {isSelected ? (
        <svg className="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : null}
    </span>
  );
}

function ResumeRowMeta({
  resume,
  viewCount,
  isSelectionMode,
  editedTime,
}: {
  resume: ResumeListItem;
  viewCount: number;
  isSelectionMode: boolean;
  editedTime: string;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href={isSelectionMode ? "#" : `/editor/${resume.id}`}
          tabIndex={isSelectionMode ? -1 : undefined}
          className={`truncate font-display text-sm font-semibold text-foreground hover:text-primary transition-colors ${
            isSelectionMode ? "pointer-events-none" : ""
          }`}
        >
          {resume.title || t("untitled")}
        </Link>
        {resume.folders ? (
          <Badge variant="secondary" className="text-[10px] font-medium">
            {resume.folders.name}
          </Badge>
        ) : null}
        {resume.is_public ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <Globe className="size-3" />
            {viewCount > 0 ? (
              <span className="inline-flex items-center gap-0.5 tabular-nums text-muted-foreground">
                <EyeIcon className="size-3" />
                {viewCount.toLocaleString()}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
      <span className="text-xs text-muted-foreground mt-0.5">
        {t("editedAgo", { time: editedTime })}
      </span>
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
  editedTime,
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
  editedTime: string;
  onToggleSelect: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onAssignFolder: (folderId: string | null) => void;
  onDelete: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  const resumeLabel = resume.title || t("resumeFallback");

  return (
    <div
      className={`relative group flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-muted/50 ${
        isLast ? "" : "border-b border-border"
      } ${isSelectionMode && isSelected ? "bg-primary/5" : ""}`}
    >
      {isSelectionMode ? (
        <button
          type="button"
          aria-pressed={isSelected}
          aria-label={isSelected ? t("deselectResumeAria", { title: resumeLabel }) : t("selectResumeAria", { title: resumeLabel })}
          onClick={onToggleSelect}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        />
      ) : null}
      {isSelectionMode ? <SelectionCheckbox isSelected={isSelected} /> : null}
      <div className="hidden sm:block h-12 w-9 shrink-0 overflow-hidden rounded border border-border bg-[var(--civy-desk)]">
        <ResumeThumbnail
          record={{ id: resume.id, title: resume.title, isPublic: resume.is_public, data: resume.data }}
          className="h-full w-full"
          insetPadding={2}
        />
      </div>
      <ResumeRowMeta resume={resume} viewCount={viewCount} isSelectionMode={isSelectionMode} editedTime={editedTime} />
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
  );
}

function buildListTimeUnits(tCommon: (key: string) => string) {
  return {
    justNow: tCommon("justNow"),
    mAgo: tCommon("mAgo"),
    hAgo: tCommon("hAgo"),
    dAgo: tCommon("dAgo"),
  };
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
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingDelete, setPendingDelete] = useState<ResumeListItem | null>(null);

  const timeUnits = useMemo(() => buildListTimeUnits(tCommon), [tCommon]);

  const runAction = (action: () => Promise<{ error?: string }>, successTitle: string): void => {
    startTransition(async () => {
      const result = await action();
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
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
    <>
      <div className="flex flex-col rounded-xl border border-border bg-card overflow-hidden">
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
            editedTime={formatRelativeTime(resume.updated_at, timeUnits, locale)}
            onToggleSelect={() => { toggleSelect(resume.id); }}
            onEdit={() => { router.push(`/editor/${resume.id}`); }}
            onDuplicate={() => { runAction(() => duplicateResume(resume.id), t("duplicateSuccess")); }}
            onAssignFolder={(folderId) => { runAction(() => assignResumeToFolder(resume.id, folderId), tCommon("movedToFolder")); }}
            onDelete={() => { setPendingDelete(resume); }}
          />
        ))}
      </div>

      <Dialog open={Boolean(pendingDelete)} onOpenChange={(next) => { if (!next) setPendingDelete(null); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{t("delete")}</DialogTitle>
            <DialogDescription>
              {t("confirmDelete")}
              {pendingDelete ? ` (${pendingDelete.title || t("untitled")})` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => { setPendingDelete(null); }}>
              {tCommon("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={() => {
                if (!pendingDelete) return;
                const id = pendingDelete.id;
                setPendingDelete(null);
                runAction(() => deleteResume(id), t("deleteSuccess"));
              }}
            >
              {t("delete")}
            </Button>
          </DialogPanel>
        </DialogContent>
      </Dialog>
    </>
  );
}
