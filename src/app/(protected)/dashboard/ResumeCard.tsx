"use client";

import type * as React from "react";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { FileText, Pencil, Trash2, Copy, EyeIcon, Folder as FolderIcon } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
  CardAction,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from "@/components/ui/menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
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

function ResumeCardFooter({
  resumeId,
  showConfirm,
  isPending,
  folders,
  onDelete,
  onCancelDelete,
  onDuplicate,
  onAssignFolder,
}: {
  resumeId: string;
  showConfirm: boolean;
  isPending: boolean;
  folders: Folder[] | undefined;
  onDelete: () => void;
  onCancelDelete: () => void;
  onDuplicate: () => void;
  onAssignFolder: (folderId: string | null) => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");

  if (showConfirm) {
    return (
      <CardFooter className="gap-2">
        <span className="text-sm text-destructive">{t("confirmDelete")}</span>
        <Button size="sm" variant="destructive" onClick={onDelete} disabled={isPending}>
          {isPending ? t("deleting") : t("delete")}
        </Button>
        <Button size="sm" variant="outline" onClick={onCancelDelete} disabled={isPending}>
          Cancel
        </Button>
      </CardFooter>
    );
  }

  return (
    <CardFooter className="gap-2">
      <Button size="sm" variant="outline" render={<Link href={`/editor/${resumeId}`} />}>
        <Pencil className="size-4" />
        {t("edit")}
      </Button>
      <Button size="sm" variant="ghost" onClick={onDuplicate} disabled={isPending} aria-label={t("duplicate")}>
        <Copy className="size-4" />
      </Button>
      {folders ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="sm" variant="ghost" disabled={isPending} aria-label={t("moveToFolder") || "Move to Folder"}>
                <FolderIcon className="size-4" />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-48 z-50">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-medium">{t("moveToFolder") || "Move to Folder"}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => { onAssignFolder(null); }}>
                {t("noFolder") || "No Folder"}
              </DropdownMenuItem>
              {folders.length > 0 ? <DropdownMenuSeparator /> : null}
              {folders.map((f) => (
                <DropdownMenuItem key={f.id} onClick={() => { onAssignFolder(f.id); }}>
                  {f.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </CardFooter>
  );
}

function ResumeTitleDisplay({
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
        className="w-full rounded border border-input bg-background px-1.5 py-0.5 text-base font-semibold outline-none ring-ring/24 focus-visible:ring-2"
        maxLength={100}
      />
    );
  }

  return (
    <CardTitle
      className="truncate text-base cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded px-1 -ml-1 transition-shadow"
      onDoubleClick={onStartRename}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStartRename();
        }
      }}
      title={t("rename")}
      aria-label={`${displayTitle}. ${t("rename")}`}
    >
      {displayTitle}
    </CardTitle>
  );
}

function ResumeCardMetadata({
  updatedAt,
  isPublic,
  viewCount,
  folderName,
}: {
  updatedAt: string;
  isPublic: boolean;
  viewCount: number | undefined;
  folderName: string | undefined;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  return (
    <CardDescription>
      {t("editedAgo", { time: formatRelativeTime(updatedAt) })}
      {isPublic && viewCount !== undefined && viewCount > 0 ? (
        <span className="ml-2 inline-flex items-center gap-1">
          <EyeIcon className="size-3" />
          {viewCount.toLocaleString()}
        </span>
      ) : null}
      {folderName ? (
        <span className="ml-2 inline-flex">
          <Badge variant="secondary" className="px-1.5 py-0 min-h-4 h-4 text-[10px] font-normal" size="sm">
            {folderName}
          </Badge>
        </span>
      ) : null}
    </CardDescription>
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

  const handleRenameSubmit = (): void => {
    const trimmed = editTitle.trim();
    setIsRenaming(false);
    if (!trimmed || trimmed === resume.title) return;
    runAction(() => saveResume(resume.id, { title: trimmed }), t("renameSuccess") || "Renamed");
  };

  const handleDelete = (): void => {
    if (!showConfirm) { setShowConfirm(true); return; }
    runAction(() => deleteResume(resume.id), t("deleteSuccess") || "Resume deleted", () => {
      onDeleted?.();
      setShowConfirm(false);
    });
  };

  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileText className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <ResumeTitleDisplay
              title={resume.title}
              isRenaming={isRenaming}
              editTitle={editTitle}
              inputRef={inputRef}
              onStartRename={() => {
                setEditTitle(resume.title);
                setIsRenaming(true);
                setTimeout(() => { inputRef.current?.select(); }, 0);
              }}
              onChangeTitle={setEditTitle}
              onSubmitRename={handleRenameSubmit}
              onCancelRename={() => { setIsRenaming(false); setEditTitle(resume.title); }}
            />
            <ResumeCardMetadata
              updatedAt={resume.updated_at}
              isPublic={resume.is_public}
              viewCount={viewCount}
              folderName={resume.folders?.name}
            />
          </div>
        </div>
        <CardAction>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            disabled={isPending}
            className={showConfirm ? "text-destructive" : ""}
            aria-label={t("delete")}
          >
            <Trash2 className="size-4" />
          </Button>
        </CardAction>
      </CardHeader>

      <ResumeCardFooter
        resumeId={resume.id}
        showConfirm={showConfirm}
        isPending={isPending}
        folders={folders}
        onDelete={handleDelete}
        onCancelDelete={() => { setShowConfirm(false); }}
        onDuplicate={() => { runAction(() => duplicateResume(resume.id), t("duplicateSuccess") || "Resume duplicated"); }}
        onAssignFolder={(folderId) => { runAction(() => assignResumeToFolder(resume.id, folderId), "Moved to folder"); }}
      />
    </Card>
  );
}
