"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, Folder as FolderIcon } from "lucide-react";
import { useDashboardShell } from "@/components/app/DashboardShellContext";
import { TipCard } from "@/components/dashboard/TipCard";
import { TemplateOfTheWeek } from "@/components/dashboard/TemplateOfTheWeek";
import { WorkspaceSummaryStrip } from "@/components/dashboard/WorkspaceSummaryStrip";
import type { ResumeListItem } from "@/lib/resumes/queries";
import type { Folder } from "@/lib/folders/actions";
import { DashboardControlBar, type SortOption } from "./DashboardControlBar";
import { FolderSidebar } from "./FolderSidebar";
import { ResumeGrid } from "./ResumeGrid";
import { ResumeList } from "./ResumeList";
import { EditFolderDialog } from "./EditFolderDialog";
import { DeleteFolderDialog } from "./DeleteFolderDialog";
import { SelectionActionBar } from "./SelectionActionBar";
import { UpgradePrompt } from "./UpgradePrompt";
import { EmailConfirmedBanner } from "./EmailConfirmedBanner";

interface ResumeDashboardClientProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folders: Folder[];
  isAtLimit: boolean;
  isPremium: boolean;
  confirmed: boolean;
}

function sortResumes(items: ResumeListItem[], sortBy: SortOption): ResumeListItem[] {
  const result = [...items];
  result.sort((a, b) => {
    switch (sortBy) {
      case "updated_desc":
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      case "updated_asc":
        return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
      case "title_asc":
        return a.title.localeCompare(b.title);
      case "title_desc":
        return b.title.localeCompare(a.title);
    }
  });
  return result;
}

function ResumeResultsView({
  resumes,
  view,
  searchQuery,
  viewCounts,
  folders,
  isSelectionMode,
  selectedResumes,
  setSelectedResumes,
}: {
  resumes: ResumeListItem[];
  view: "grid" | "list";
  searchQuery: string;
  viewCounts: Record<string, number>;
  folders: Folder[];
  isSelectionMode: boolean;
  selectedResumes: Set<string>;
  setSelectedResumes: (selected: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");

  if (resumes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-16 px-6 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
          {searchQuery ? <Search className="size-5" /> : <FolderIcon className="size-5" />}
        </div>
        <h3 className="font-display text-base font-semibold">
          {searchQuery ? t("noSearchResults") : t("emptyFolder")}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {searchQuery ? t("noSearchResultsDesc") : t("emptyFolderDesc")}
        </p>
      </div>
    );
  }

  const sharedProps = { resumes, viewCounts, folders, isSelectionMode, selectedResumes, setSelectedResumes };
  return view === "grid" ? <ResumeGrid {...sharedProps} /> : <ResumeList {...sharedProps} />;
}

function useFilteredResumes(
  resumes: ResumeListItem[],
  searchQuery: string,
  sortBy: SortOption,
  selectedFolder: string,
) {
  const filteredAndSortedResumes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = resumes.filter((r) => {
      if (selectedFolder !== "all" && r.folder_id !== selectedFolder) return false;
      if (query && !r.title.toLowerCase().includes(query)) return false;
      return true;
    });
    return sortResumes(filtered, sortBy);
  }, [resumes, searchQuery, sortBy, selectedFolder]);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = { all: resumes.length };
    for (const r of resumes) {
      if (r.folder_id) counts[r.folder_id] = (counts[r.folder_id] ?? 0) + 1;
    }
    return counts;
  }, [resumes]);

  return { filteredAndSortedResumes, folderCounts };
}

function useSlashFocusShortcut(inputRef: React.RefObject<HTMLInputElement | null>): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [inputRef]);
}

function FolderDialogs({
  editingFolder,
  deletingFolder,
  selectedFolder,
  onClearEdit,
  onClearDelete,
  onResetSelected,
}: {
  editingFolder: Folder | null;
  deletingFolder: Folder | null;
  selectedFolder: string;
  onClearEdit: () => void;
  onClearDelete: () => void;
  onResetSelected: () => void;
}): React.JSX.Element {
  return (
    <>
      <EditFolderDialog
        folder={editingFolder}
        open={Boolean(editingFolder)}
        onOpenChange={(open) => { if (!open) onClearEdit(); }}
      />
      <DeleteFolderDialog
        folder={deletingFolder}
        open={Boolean(deletingFolder)}
        onOpenChange={(open) => { if (!open) onClearDelete(); }}
        onSuccess={() => { if (selectedFolder === deletingFolder?.id) onResetSelected(); }}
      />
    </>
  );
}

export function ResumeDashboardClient({
  resumes,
  viewCounts,
  folders,
  isAtLimit,
  isPremium,
  confirmed,
}: ResumeDashboardClientProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const shell = useDashboardShell();
  const setSidebarSlot = shell?.setSidebarSlot;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedResumes, setSelectedResumes] = useState<Set<string>>(() => new Set());

  const { filteredAndSortedResumes, folderCounts } = useFilteredResumes(resumes, searchQuery, sortBy, selectedFolder);
  useSlashFocusShortcut(searchInputRef);

  useEffect(() => {
    if (!setSidebarSlot) return;
    setSidebarSlot(
      <FolderSidebar
        folders={folders}
        selectedFolder={selectedFolder}
        folderCounts={folderCounts}
        onSelectFolder={(folderId) => { setSelectedFolder(folderId); setIsSelectionMode(false); setSelectedResumes(new Set()); }}
        onEditFolder={setEditingFolder}
        onDeleteFolder={setDeletingFolder}
      />,
    );
    return () => { setSidebarSlot(null); };
  }, [setSidebarSlot, folders, selectedFolder, folderCounts]);

  const activeHeading =
    selectedFolder === "all"
      ? t("title")
      : (folders.find((f) => f.id === selectedFolder)?.name ?? t("title"));

  return (
    <>
      <div className="space-y-6">
        {confirmed ? <EmailConfirmedBanner /> : null}
        <DashboardControlBar
          heading={activeHeading}
          count={filteredAndSortedResumes.length}
          view={view}
          onViewChange={setView}
          isSelectionMode={isSelectionMode}
          onToggleSelection={() => { setIsSelectionMode((prev) => !prev); setSelectedResumes(new Set()); }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchInputRef={searchInputRef}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />
        <WorkspaceSummaryStrip resumes={resumes} viewCounts={viewCounts} folderCount={folders.length} />
        <ResumeResultsView
          resumes={filteredAndSortedResumes}
          view={view}
          searchQuery={searchQuery}
          viewCounts={viewCounts}
          folders={folders}
          isSelectionMode={isSelectionMode}
          selectedResumes={selectedResumes}
          setSelectedResumes={setSelectedResumes}
        />
        {isAtLimit && !isPremium ? <UpgradePrompt /> : null}
        <div className="grid grid-cols-1 gap-4 pt-6 border-t border-border md:grid-cols-2">
          <TemplateOfTheWeek />
          <TipCard />
        </div>
      </div>
      <FolderDialogs
        editingFolder={editingFolder}
        deletingFolder={deletingFolder}
        selectedFolder={selectedFolder}
        onClearEdit={() => { setEditingFolder(null); }}
        onClearDelete={() => { setDeletingFolder(null); }}
        onResetSelected={() => { setSelectedFolder("all"); }}
      />
      <SelectionActionBar
        selectedResumes={selectedResumes}
        setSelectedResumes={setSelectedResumes}
        setIsSelectionMode={setIsSelectionMode}
      />
    </>
  );
}
