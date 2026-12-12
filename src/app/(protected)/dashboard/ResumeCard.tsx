"use client";

import type * as React from "react";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  Copy,
  EyeIcon,
  Folder as FolderIcon,
  Globe,
  Link2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
import { formatRelativeTime } from "@/lib/resume-helpers";
import { deleteResume, duplicateResume, saveResume } from "@/lib/resumes/actions";
import type { ResumeListItem } from "@/lib/resumes/queries";
import { assignResumeToFolder } from "@/lib/resumes/management-actions";
import type { Folder } from "@/lib/folders/actions";

interface ResumeCardProps {
  resume: ResumeListItem;
  viewCount?: number;
  folders?: Folder[];
  onDeleted?: () => void;
}

function ResumeTitleSlot({
  title,
  isRenaming,
  editTitle,
  inputRef,
  onStartRename,
  onChangeTitle,
  onSubmitRename,
  onCancelRename,
}: {
  title: string;
  isRenaming: boolean;
  editTitle: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onStartRename: () => void;
  onChangeTitle: (value: string) => void;
  onSubmitRename: () => void;
  onCancelRename: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  const displayTitle = title || t("untitled");

  if (isRenaming) {
    return (
      <input
        ref={inputRef}
        value={editTitle}
        onChange={(e) => { onChangeTitle(e.target.value); }}
        onBlur={onSubmitRename}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmitRename();
          } else if (e.key === "Escape") {
            onCancelRename();
          }
        }}
        className="w-full rounded border border-input bg-background px-1.5 py-0.5 text-sm font-semibold outline-none ring-ring/30 focus-visible:ring-2"
        maxLength={100}
      />
    );
  }

  return (
    <button
      type="button"
      onDoubleClick={onStartRename}
      onClick={onStartRename}
      className="block w-full truncate text-left font-display text-sm font-semibold tracking-tight text-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
      title={t("rename")}
    >
      {displayTitle}
    </button>
  );
}

function ResumeCardMenu({
  resume,
  folders,
  isPending,
  onEdit,
  onRename,
  onCopyLink,
  onDuplicate,
  onAssignFolder,
  onRequestDelete,
}: {
  resume: ResumeListItem;
  folders: Folder[] | undefined;
  isPending: boolean;
  onEdit: () => void;
  onRename: () => void;
  onCopyLink: () => void;
  onDuplicate: () => void;
  onAssignFolder: (folderId: string | null) => void;
  onRequestDelete: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            size="icon-xs"
            variant="ghost"
            disabled={isPending}
            aria-label="Resume actions"
            className="text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className="mr-2 size-4" />
          {t("edit")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onRename}>
          <Pencil className="mr-2 size-4 opacity-70" />
          {t("rename")}
        </DropdownMenuItem>
        {resume.is_public && resume.slug ? (
          <DropdownMenuItem onClick={onCopyLink}>
            <Link2 className="mr-2 size-4" />
            Copy link
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onDuplicate}>
          <Copy className="mr-2 size-4" />
          {t("duplicate")}
        </DropdownMenuItem>
        {folders ? (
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
                {folders.map((folder) => (
                  <DropdownMenuItem key={folder.id} onClick={() => { onAssignFolder(folder.id); }}>
                    {folder.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onRequestDelete}>
          <Trash2 className="mr-2 size-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ResumeCardThumbnailLink({
  resume,
  viewCount,
}: {
  resume: ResumeListItem;
  viewCount: number | undefined;
}): React.JSX.Element {
  return (
    <Link
      href={`/editor/${resume.id}`}
      className="relative block h-52 w-full overflow-hidden border-b border-border/70 bg-[var(--civy-desk)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <div className="h-full w-full transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:-translate-y-1 motion-reduce:group-hover:translate-y-0">
        <ResumeThumbnail
          record={{
            id: resume.id,
            title: resume.title,
            isPublic: resume.is_public,
            data: resume.data,
          }}
          className="h-full w-full"
          insetPadding={22}
        />
      </div>

      {resume.is_public ? (
        <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-card/92 px-2 py-0.5 text-[11px] font-medium text-foreground backdrop-blur-sm">
          <Globe className="size-3 text-primary" />
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <EyeIcon className="size-3 opacity-70" />
              {viewCount.toLocaleString()}
            </span>
          ) : (
            <span>Live</span>
          )}
        </div>
      ) : null}
    </Link>
  );
}

function ResumeCardDeleteRow({
  isPending,
  onConfirm,
  onCancel,
}: {
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-destructive truncate">{t("confirmDelete")}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="xs" variant="destructive" disabled={isPending} onClick={onConfirm}>
          {isPending ? t("deleting") : t("delete")}
        </Button>
        <Button size="xs" variant="outline" disabled={isPending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function ResumeCard({ resume, viewCount, folders, onDeleted }: ResumeCardProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [editTitle, setEditTitle] = useState(resume.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const runAction = (action: () => Promise<{ error?: string }>, successTitle: string, onOk?: () => void): void => {
    startTransition(async () => {
      const result = await action();
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      toastManager.add({ type: "success", title: successTitle });
      onOk?.();
      router.refresh();
    });
  };

  const startRename = (): void => {
    setEditTitle(resume.title);
    setIsRenaming(true);
    setTimeout(() => { inputRef.current?.select(); }, 0);
  };

  const handleRenameSubmit = (): void => {
    const trimmed = editTitle.trim();
    setIsRenaming(false);
    if (!trimmed || trimmed === resume.title) return;
    runAction(() => saveResume(resume.id, { title: trimmed }), t("renameSuccess") || "Renamed");
  };

  const handleCopyShareLink = (): void => {
    if (!resume.slug) return;
    void navigator.clipboard.writeText(`${window.location.origin}/p/${resume.slug}`).then(() => {
      toastManager.add({ type: "success", title: "Link copied" });
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/20 hover:shadow-md">
      <ResumeCardThumbnailLink resume={resume} viewCount={viewCount} />
      <div className="flex flex-col gap-2 p-3.5">
        {showConfirm ? (
          <ResumeCardDeleteRow
            isPending={isPending}
            onConfirm={() => {
              runAction(() => deleteResume(resume.id), t("deleteSuccess") || "Resume deleted", () => {
                onDeleted?.();
                setShowConfirm(false);
              });
            }}
            onCancel={() => { setShowConfirm(false); }}
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <ResumeTitleSlot
                  title={resume.title}
                  isRenaming={isRenaming}
                  editTitle={editTitle}
                  inputRef={inputRef}
                  onStartRename={startRename}
                  onChangeTitle={setEditTitle}
                  onSubmitRename={handleRenameSubmit}
                  onCancelRename={() => { setIsRenaming(false); setEditTitle(resume.title); }}
                />
              </div>
              <ResumeCardMenu
                resume={resume}
                folders={folders}
                isPending={isPending}
                onEdit={() => { router.push(`/editor/${resume.id}`); }}
                onRename={startRename}
                onCopyLink={handleCopyShareLink}
                onDuplicate={() => { runAction(() => duplicateResume(resume.id), t("duplicateSuccess") || "Resume duplicated"); }}
                onAssignFolder={(folderId) => { runAction(() => assignResumeToFolder(resume.id, folderId), "Moved to folder"); }}
                onRequestDelete={() => { setShowConfirm(true); }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">{t("editedAgo", { time: formatRelativeTime(resume.updated_at) })}</span>
              {resume.folders?.name ? (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-medium shrink-0">
                  {resume.folders.name}
                </Badge>
              ) : null}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
