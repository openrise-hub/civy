"use client";

import type * as React from "react";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Copy,
  Folder as FolderIcon,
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
import { formatRelativeTime } from "@/lib/resume-helpers";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { computeResumeReadiness } from "@/lib/resumes/readiness";
import { getTemplateEntry } from "@/lib/templates/registry";
import { deleteResume, duplicateResume, saveResume } from "@/lib/resumes/actions";
import type { ResumeListItem } from "@/lib/resumes/queries";
import { assignResumeToFolder } from "@/lib/resumes/management-actions";
import type { Folder } from "@/lib/folders/actions";
import { ResumeCardThumbnailLink } from "./ResumeCardThumbnail";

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
          if (e.key === "Enter") { e.preventDefault(); onSubmitRename(); }
          else if (e.key === "Escape") onCancelRename();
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
            size="icon-sm"
            variant="ghost"
            disabled={isPending}
            aria-label={t("resumeActionsAria")}
            className="size-8 text-muted-foreground hover:text-foreground shrink-0"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onEdit}><Pencil className="me-2 size-4" />{t("edit")}</DropdownMenuItem>
        <DropdownMenuItem onClick={onRename}><Pencil className="me-2 size-4 opacity-70" />{t("rename")}</DropdownMenuItem>
        {resume.is_public && resume.slug ? (
          <DropdownMenuItem onClick={onCopyLink}><Link2 className="me-2 size-4" />{t("copyLink")}</DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onDuplicate}><Copy className="me-2 size-4" />{t("duplicate")}</DropdownMenuItem>
        {folders ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger><FolderIcon className="me-2 size-4" />{t("moveToFolder")}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => { onAssignFolder(null); }}>{t("noFolder")}</DropdownMenuItem>
                {folders.length > 0 ? <DropdownMenuSeparator /> : null}
                {folders.map((folder) => (
                  <DropdownMenuItem key={folder.id} onClick={() => { onAssignFolder(folder.id); }}>{folder.name}</DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onRequestDelete}><Trash2 className="me-2 size-4" />{t("delete")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
  const tCommon = useTranslations("common");
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-destructive truncate">{t("confirmDelete")}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="xs" variant="destructive" disabled={isPending} onClick={onConfirm}>
          {isPending ? t("deleting") : t("delete")}
        </Button>
        <Button size="xs" variant="outline" disabled={isPending} onClick={onCancel}>{tCommon("cancel")}</Button>
      </div>
    </div>
  );
}

function ResumeCardMetaRow({
  editedLabel,
  folderName,
  completed,
  total,
  percent,
}: {
  editedLabel: string;
  folderName: string | undefined;
  completed: number;
  total: number;
  percent: number;
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span className="truncate">{editedLabel}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        {folderName ? (
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] font-medium">
            {folderName}
          </Badge>
        ) : null}
        <span className="inline-flex items-center gap-1.5 tabular-nums text-[11px] font-medium text-foreground/80">
          <span className="h-1.5 w-10 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 motion-reduce:transition-none"
              style={{ transform: `scaleX(${String(Math.max(0, Math.min(1, percent / 100)))})` }}
            />
          </span>
          {completed}/{total}
        </span>
      </div>
    </div>
  );
}

function buildTimeUnits(tCommon: (key: string) => string) {
  return {
    justNow: tCommon("justNow"),
    mAgo: tCommon("mAgo"),
    hAgo: tCommon("hAgo"),
    dAgo: tCommon("dAgo"),
  };
}

export function ResumeCard({ resume, viewCount, folders, onDeleted }: ResumeCardProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const tTplNames = useTranslations("templates.names");
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [editTitle, setEditTitle] = useState(resume.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const hydratedResume = useMemo(
    () => hydrateResumeFromRecord({ id: resume.id, title: resume.title, isPublic: resume.is_public, data: resume.data ?? {} }),
    [resume.id, resume.title, resume.is_public, resume.data],
  );
  const readiness = useMemo(() => computeResumeReadiness(hydratedResume), [hydratedResume]);
  const templateKey = hydratedResume.metadata.template || "modern";
  const templateEntry = getTemplateEntry(templateKey);
  const templateLabel = templateEntry ? tTplNames(templateEntry.id) : templateKey;
  const timeUnits = useMemo(() => buildTimeUnits(tCommon), [tCommon]);

  const runAction = (action: () => Promise<{ error?: string }>, successTitle: string, onOk?: () => void): void => {
    startTransition(async () => {
      const result = await action();
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      toastManager.add({ type: "success", title: successTitle });
      onOk?.();
      router.refresh();
    });
  };
  const startRename = (): void => { setEditTitle(resume.title); setIsRenaming(true); setTimeout(() => { inputRef.current?.select(); }, 0); };
  const handleRenameSubmit = (): void => {
    const trimmed = editTitle.trim();
    setIsRenaming(false);
    if (trimmed && trimmed !== resume.title) runAction(() => saveResume(resume.id, { title: trimmed }), t("renameSuccess"));
  };
  const handleCopyShareLink = (): void => {
    if (!resume.slug) return;
    void navigator.clipboard.writeText(`${window.location.origin}/p/${resume.slug}`).then(() => { toastManager.add({ type: "success", title: t("linkCopied") }); });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/20 hover:shadow-md">
      <ResumeCardThumbnailLink resume={resume} hydratedResume={hydratedResume} templateLabel={templateLabel} viewCount={viewCount} onCopyLink={handleCopyShareLink} />
      <div className="flex flex-col gap-2.5 p-3.5">
        {showConfirm ? (
          <ResumeCardDeleteRow
            isPending={isPending}
            onConfirm={() => { runAction(() => deleteResume(resume.id), t("deleteSuccess"), () => { onDeleted?.(); setShowConfirm(false); }); }}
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
                onDuplicate={() => { runAction(() => duplicateResume(resume.id), t("duplicateSuccess")); }}
                onAssignFolder={(folderId) => { runAction(() => assignResumeToFolder(resume.id, folderId), tCommon("movedToFolder")); }}
                onRequestDelete={() => { setShowConfirm(true); }}
              />
            </div>
            <ResumeCardMetaRow
              editedLabel={t("editedAgo", { time: formatRelativeTime(resume.updated_at, timeUnits, locale) })}
              folderName={resume.folders?.name}
              completed={readiness.completed}
              total={readiness.total}
              percent={readiness.percent}
            />
          </>
        )}
      </div>
    </article>
  );
}
