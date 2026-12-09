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
    <aside className="w-full md:w-56 shrink-0 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm tracking-tight text-muted-foreground uppercase">
          {t("folders")}
        </h3>
      </div>

      <CreateFolderDialog />

      <nav className="flex flex-col gap-1">
        <Button
          variant={selectedFolder === "all" ? "secondary" : "ghost"}
          className="justify-start px-3"
          onClick={() => { onSelectFolder("all"); }}
        >
          <FolderClosed className="mr-2 size-4 opacity-70" />
          <span className="flex-1 text-left">{t("allResumes")}</span>
          <span className="text-xs text-muted-foreground">{folderCounts.all ?? 0}</span>
        </Button>

        {folders.map((folder) => {
          const isSelected = selectedFolder === folder.id;
          const count = folderCounts[folder.id] ?? 0;
          return (
            <div key={folder.id} className="group relative flex items-center">
              <Button
                variant={isSelected ? "secondary" : "ghost"}
                className={`flex-1 justify-start px-3 pe-8 transition-colors ${isSelected ? "font-medium" : "font-normal text-muted-foreground hover:text-foreground"}`}
                onClick={() => { onSelectFolder(folder.id); }}
              >
                <FolderIcon className={`mr-2 size-4 transition-colors ${isSelected ? "fill-current" : ""}`} />
                <span className="flex-1 text-left truncate">{folder.name}</span>
                <span className="text-xs text-muted-foreground">{count}</span>
              </Button>

              <div className="absolute right-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="icon-sm" variant="ghost" aria-label="More options">
                        <MoreVertical className="size-4" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => { onEditFolder(folder); }}>
                      <Pencil className="mr-2 size-4" /> {t("renameFolder") || "Rename"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { onDeleteFolder(folder); }} variant="destructive">
                      <Trash2 className="mr-2 size-4" /> {t("delete") || "Delete"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
