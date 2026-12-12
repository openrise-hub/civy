"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, LayoutGrid, List as ListIcon, Folder as FolderIcon, CheckSquare, X } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app/AppShell";
import { TipCard } from "@/components/dashboard/TipCard";
import { TemplateOfTheWeek } from "@/components/dashboard/TemplateOfTheWeek";
import type { ResumeListItem } from "@/lib/resumes/queries";
import type { Folder } from "@/lib/folders/actions";
import { FolderSidebar } from "./FolderSidebar";
import { ResumeGrid } from "./ResumeGrid";
import { ResumeList } from "./ResumeList";
import { EditFolderDialog } from "./EditFolderDialog";
import { DeleteFolderDialog } from "./DeleteFolderDialog";
import { SelectionActionBar } from "./SelectionActionBar";
import { UpgradePrompt } from "./UpgradePrompt";
import { EmailConfirmedBanner } from "./EmailConfirmedBanner";

type SortOption = "updated_desc" | "updated_asc" | "title_asc" | "title_desc";

interface ResumeDashboardClientProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folders: Folder[];
  isAtLimit: boolean;
  isPremium: boolean;
  maxResumes: number;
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

function DashboardControlBar({
  heading,
  count,
  view,
  onViewChange,
  isSelectionMode,
  onToggleSelection,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
}: {
  heading: string;
  count: number;
  view: "grid" | "list";
  onViewChange: (view: "grid" | "list") => void;
  isSelectionMode: boolean;
  onToggleSelection: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  const sortLabels: Record<SortOption, string> = {
    updated_desc: t("sortLastEdited"),
    updated_asc: t("sortOldest"),
    title_asc: t("sortTitleAsc"),
    title_desc: t("sortTitleDesc"),
  };

  return (
    <div className="flex flex-col gap-4 pb-5 border-b border-border lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-baseline gap-2.5 min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground truncate">
          {heading}
        </h1>
        <span className="text-sm font-medium tabular-nums text-muted-foreground">{count}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-full sm:w-56">
          <InputGroupAddon><Search className="size-4 text-muted-foreground" /></InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => { onSearchChange(e.target.value); }}
          />
        </InputGroup>

        <Select
          value={sortBy}
          onValueChange={(val: SortOption | null) => { if (val) onSortChange(val); }}
          modal={false}
        >
          <SelectTrigger className="w-40">
            <SelectValue>{sortLabels[sortBy]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated_desc">{t("sortLastEdited")}</SelectItem>
            <SelectItem value="updated_asc">{t("sortOldest")}</SelectItem>
            <SelectItem value="title_asc">{t("sortTitleAsc")}</SelectItem>
            <SelectItem value="title_desc">{t("sortTitleDesc")}</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant={isSelectionMode ? "secondary" : "outline"}
          size="icon"
          onClick={onToggleSelection}
          aria-label={isSelectionMode ? t("cancelSelection") : t("selectResumes")}
          title={isSelectionMode ? t("cancelSelection") : t("selectResumes")}
        >
          {isSelectionMode ? <X className="size-4" /> : <CheckSquare className="size-4" />}
        </Button>

        <ToggleGroup
          value={[view]}
          onValueChange={(values: unknown[]) => {
            const first = values[0];
            if (first === "grid" || first === "list") onViewChange(first);
          }}
        >
          <ToggleGroupItem value="grid" aria-label={t("gridView")}><LayoutGrid className="size-4" /></ToggleGroupItem>
          <ToggleGroupItem value="list" aria-label={t("listView")}><ListIcon className="size-4" /></ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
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
  maxResumes,
  confirmed,
}: ResumeDashboardClientProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedResumes, setSelectedResumes] = useState<Set<string>>(() => new Set());

  const { filteredAndSortedResumes, folderCounts } = useFilteredResumes(
    resumes,
    searchQuery,
    sortBy,
    selectedFolder,
  );

  const activeHeading =
    selectedFolder === "all"
      ? t("title")
      : (folders.find((f) => f.id === selectedFolder)?.name ?? t("title"));

  const folderSlot = (
    <FolderSidebar
      folders={folders}
      selectedFolder={selectedFolder}
      folderCounts={folderCounts}
      onSelectFolder={(folderId) => {
        setSelectedFolder(folderId);
        setIsSelectionMode(false);
        setSelectedResumes(new Set());
      }}
      onEditFolder={setEditingFolder}
      onDeleteFolder={setDeletingFolder}
    />
  );

  return (
    <AppShell sidebarSlot={folderSlot} isAtLimit={isAtLimit} resumeCount={resumes.length} maxResumes={maxResumes}>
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
          sortBy={sortBy}
          onSortChange={setSortBy}
        />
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
    </AppShell>
  );
}
