"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastManager } from "@/components/ui/toast";
import { updateFolder, type Folder } from "@/lib/folders/actions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

interface EditFolderDialogProps {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function isSubmitBlocked(name: string, folder: Folder | null, isPending: boolean): boolean {
  const trimmed = name.trim();
  return !trimmed || trimmed === folder?.name || isPending;
}

export function EditFolderDialog({
  folder,
  open,
  onOpenChange,
}: EditFolderDialogProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [name, setName] = useState(folder?.name ?? "");
  const [prevFolderId, setPrevFolderId] = useState(folder?.id);
  const [isPending, startTransition] = useTransition();

  if (folder?.id !== prevFolderId) {
    setPrevFolderId(folder?.id);
    setName(folder?.name ?? "");
  }

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!folder || !name.trim()) return;
    startTransition(async () => {
      const result = await updateFolder(folder.id, name);
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      toastManager.add({ type: "success", title: t("folderRenamed") });
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("renameFolder")}</DialogTitle>
            <DialogDescription>{t("renameFolderDesc")}</DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-0 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-folder-name">{t("folderName")}</Label>
              <Input
                id="edit-folder-name"
                value={name}
                onChange={(e) => { setName(e.target.value); }}
                placeholder={t("folderNamePlaceholder")}
                autoFocus
                disabled={isPending}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" disabled={isPending}>{tCommon("cancel")}</Button>} />
            <Button type="submit" disabled={isSubmitBlocked(name, folder, isPending)}>
              {isPending ? `${tCommon("save")}...` : tCommon("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
