"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { FolderClosed, Folder as FolderIcon, MoreVertical, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import type { Folder } from "@/lib/folders/actions";
import { CreateFolderDialog } from "./CreateFolderDialog";
import { cn } from "@/lib/utils";

interface FolderSidebarProps {
  folders: Folder[];
  selectedFolder: string;
  folderCounts: Record<string, number>;
  onSelectFolder: (folderId: string) => void;
  onEditFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
}

export function FolderSidebar({
  folders,
  selectedFolder,
  folderCounts,
  onSelectFolder,
  onEditFolder,
  onDeleteFolder,
}: FolderSidebarProps): React.JSX.Element {
  const t = useTranslations("dashboard");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-2">
        <span className="text-xs font-medium text-muted-foreground">{t("folders")}</span>
      </div>

      <nav className="flex flex-col gap-0.5" aria-label={t("folders")}>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
            selectedFolder === "all"
              ? "bg-sidebar-accent text-foreground font-medium"
              : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
          )}
          onClick={() => { onSelectFolder("all"); }}
        >
          <FolderClosed className="size-3.5 shrink-0 opacity-75" />
          <span className="flex-1 text-left truncate">{t("allResumes")}</span>
          <span className="text-xs tabular-nums text-muted-foreground">{folderCounts.all ?? 0}</span>
        </button>

        {folders.map((folder) => {
          const isSelected = selectedFolder === folder.id;
          const count = folderCounts[folder.id] ?? 0;
          return (
            <div key={folder.id} className="group relative flex items-center">
              <button
                type="button"
                className={cn(
                  "flex flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 pe-7 text-sm transition-colors min-w-0",
                  isSelected
                    ? "bg-sidebar-accent text-foreground font-medium"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
                )}
                onClick={() => { onSelectFolder(folder.id); }}
              >
                <FolderIcon className={cn("size-3.5 shrink-0", isSelected ? "text-primary" : "opacity-75")} />
                <span className="flex-1 text-left truncate">{folder.name}</span>
                <span className="text-xs tabular-nums text-muted-foreground group-hover:opacity-0 transition-opacity">
                  {count}
                </span>
              </button>

              <div className="absolute right-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="icon-xs" variant="ghost" aria-label="More options">
                        <MoreVertical className="size-3.5" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => { onEditFolder(folder); }}>
                      <Pencil className="mr-2 size-4" />
                      {t("renameFolder") || "Rename"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { onDeleteFolder(folder); }} variant="destructive">
                      <Trash2 className="mr-2 size-4" />
                      {t("delete") || "Delete"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="pt-1">
        <CreateFolderDialog />
      </div>
    </div>
  );
}
