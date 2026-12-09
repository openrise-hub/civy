"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, LayoutGrid, List as ListIcon, Folder as FolderIcon, CheckSquare, X } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { ResumeListItem } from "@/lib/resumes/queries";
import type { Folder } from "@/lib/folders/actions";
import { FolderSidebar } from "./FolderSidebar";
import { ResumeGrid } from "./ResumeGrid";
import { ResumeList } from "./ResumeList";
import { EditFolderDialog } from "./EditFolderDialog";
import { DeleteFolderDialog } from "./DeleteFolderDialog";
import { SelectionActionBar } from "./SelectionActionBar";

type SortOption = "updated_desc" | "updated_asc" | "title_asc" | "title_desc";

interface ResumeDashboardClientProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folders: Folder[];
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

function DashboardToolbar({
  view,
  onViewChange,
  isSelectionMode,
  onToggleSelection,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
}: {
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
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-muted/30 p-4 rounded-xl border">
      <div className="flex items-center gap-4 w-full sm:w-auto">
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

        <Separator orientation="vertical" className="h-6 hidden sm:block" />

        <Button
          variant={isSelectionMode ? "secondary" : "outline"}
          size="icon"
          onClick={onToggleSelection}
          aria-label={isSelectionMode ? t("cancelSelection") : t("selectResumes")}
          title={isSelectionMode ? t("cancelSelection") : t("selectResumes")}
        >
          {isSelectionMode ? <X className="size-4" /> : <CheckSquare className="size-4" />}
        </Button>

        <Separator orientation="vertical" className="h-6" />
        <InputGroup className="w-full sm:w-64">
          <InputGroupAddon><Search className="size-4 text-muted-foreground" /></InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => { onSearchChange(e.target.value); }}
          />
        </InputGroup>
      </div>
      <div className="w-full sm:w-auto flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground shrink-0">{t("sortBy")}</span>
        <Select
          value={sortBy}
          onValueChange={(val: SortOption | null) => { if (val) onSortChange(val); }}
          modal={false}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue>{sortLabels[sortBy]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated_desc">{t("sortLastEdited")}</SelectItem>
            <SelectItem value="updated_asc">{t("sortOldest")}</SelectItem>
            <SelectItem value="title_asc">{t("sortTitleAsc")}</SelectItem>
            <SelectItem value="title_desc">{t("sortTitleDesc")}</SelectItem>
          </SelectContent>
        </Select>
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
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 py-16 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
          {searchQuery ? (
            <Search className="size-6 text-muted-foreground" />
          ) : (
            <FolderIcon className="size-6 text-muted-foreground" />
          )}
        </div>
        <h3 className="text-lg font-semibold">{searchQuery ? t("noSearchResults") : t("emptyFolder")}</h3>
        <p className="text-muted-foreground">{searchQuery ? t("noSearchResultsDesc") : t("emptyFolderDesc")}</p>
      </div>
    );
  }

  const sharedProps = { resumes, viewCounts, folders, isSelectionMode, selectedResumes, setSelectedResumes };
  return view === "grid" ? <ResumeGrid {...sharedProps} /> : <ResumeList {...sharedProps} />;
}

export function ResumeDashboardClient({
  resumes,
  viewCounts,
  folders,
}: ResumeDashboardClientProps): React.JSX.Element {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedResumes, setSelectedResumes] = useState<Set<string>>(() => new Set());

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

  return (
    <div className="flex flex-col md:flex-row gap-8">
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
      <EditFolderDialog
        folder={editingFolder}
        open={Boolean(editingFolder)}
        onOpenChange={(open) => { if (!open) setEditingFolder(null); }}
      />
      <DeleteFolderDialog
        folder={deletingFolder}
        open={Boolean(deletingFolder)}
        onOpenChange={(open) => { if (!open) setDeletingFolder(null); }}
        onSuccess={() => { if (selectedFolder === deletingFolder?.id) setSelectedFolder("all"); }}
      />
      <div className="flex-1 space-y-6 min-w-0">
        <DashboardToolbar
          view={view}
          onViewChange={setView}
          isSelectionMode={isSelectionMode}
          onToggleSelection={() => {
            setIsSelectionMode((prev) => !prev);
            setSelectedResumes(new Set());
          }}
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
      </div>
      <SelectionActionBar
        selectedResumes={selectedResumes}
        setSelectedResumes={setSelectedResumes}
        setIsSelectionMode={setIsSelectionMode}
      />
    </div>
  );
}
