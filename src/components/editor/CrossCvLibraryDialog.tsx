"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import {
  collectCurrentResumeFingerprints,
  type CrossCvLibrary,
  type LibraryCategory,
  type LibraryEntry,
} from "@/lib/resumes/cross-cv-library";
import { getCrossCvLibrary } from "@/lib/resumes/library-actions";
import {
  FilterPillsBar,
  LibraryListPanel,
  type CategoryFilter,
} from "./CrossCvLibraryFilters";

interface CrossCvLibraryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentResumeId: string;
  targetSectionId?: string | null;
  targetSectionTitle?: string | null;
  initialCategory?: LibraryCategory | "all";
}

function matchesSearch(entry: LibraryEntry, query: string): boolean {
  if (!query) return true;
  const haystacks = [
    entry.title,
    entry.subtitle,
    entry.sectionTitle,
    entry.preview,
    ...entry.sources.map((src) => src.resumeTitle),
  ];
  return haystacks.some((text) => text.toLowerCase().includes(query));
}

function filterLibraryEntries(
  entries: LibraryEntry[],
  category: CategoryFilter,
  sourceResumeId: string,
  rawQuery: string,
): LibraryEntry[] {
  const query = rawQuery.trim().toLowerCase();
  return entries.filter((entry) => {
    if (category !== "all" && entry.category !== category) return false;
    if (sourceResumeId !== "all" && !entry.sources.some((src) => src.resumeId === sourceResumeId)) {
      return false;
    }
    return matchesSearch(entry, query);
  });
}

function useCrossCvLibraryData(open: boolean, currentResumeId: string) {
  const [library, setLibrary] = useState<CrossCvLibrary | null>(null);
  const [loading, setLoading] = useState(open);
  const [failed, setFailed] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void getCrossCvLibrary(currentResumeId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setFailed(true);
        setLoading(false);
        return;
      }
      setLibrary(result.library);
      setFailed(false);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [open, currentResumeId, reloadNonce]);

  const reload = useCallback((): void => {
    setLoading(true);
    setFailed(false);
    setReloadNonce((n) => n + 1);
  }, []);

  return { library, loading, failed, reload };
}

function useLibraryPickerController(
  open: boolean,
  currentResumeId: string,
  initialCategory: CategoryFilter,
  onOpenChange: (open: boolean) => void,
) {
  const t = useTranslations("editor.crossCvPicker");
  const tForm = useTranslations("editor.formEditor");
  const currentSections = useResumeStore((state) => state.resume.sections);
  const importLibraryEntries = useResumeStore((state) => state.importLibraryEntries);

  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const { library, loading, failed, reload } = useCrossCvLibraryData(open, currentResumeId);
  const entries = useMemo(() => library?.entries ?? [], [library]);
  const sourceResumes = library?.sourceResumes ?? [];

  const existingFingerprints = useMemo(
    () => collectCurrentResumeFingerprints(currentSections),
    [currentSections],
  );

  const filteredEntries = useMemo(
    () => filterLibraryEntries(entries, category, sourceFilter, query),
    [entries, category, sourceFilter, query],
  );

  const visibleSelectableIds = useMemo(
    () =>
      filteredEntries
        .filter((entry) => !existingFingerprints.has(entry.fingerprint))
        .map((entry) => entry.id),
    [filteredEntries, existingFingerprints],
  );

  const toggleEntry = (id: string): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleInsert = (targetSectionId: string | null): void => {
    const selectedEntries = entries.filter((entry) => selectedIds.has(entry.id));
    if (selectedEntries.length === 0) return;

    const insertedCount = importLibraryEntries(selectedEntries, targetSectionId);
    onOpenChange(false);

    if (insertedCount === 0) {
      toastManager.add({ type: "info", title: t("nothingInsertedToast") });
      return;
    }

    toastManager.add({
      type: "success",
      title: t("insertedToast", { count: insertedCount }),
      actionProps: {
        children: tForm("undo"),
        onClick: () => { useResumeStore.getState().undo(); },
      },
    });
  };

  const resetFilters = (): void => {
    setCategory("all");
    setSourceFilter("all");
    setQuery("");
  };

  return {
    category,
    setCategory,
    sourceFilter,
    setSourceFilter,
    query,
    setQuery,
    selectedIds,
    setSelectedIds,
    loading,
    failed,
    reload,
    entries,
    sourceResumes,
    existingFingerprints,
    filteredEntries,
    visibleSelectableIds,
    toggleEntry,
    handleInsert,
    resetFilters,
  };
}

function resolveDialogLabels(
  targetSectionId: string | null,
  targetSectionTitle: string | null,
  selectedCount: number,
  t: ReturnType<typeof useTranslations<"editor.crossCvPicker">>,
): { headingText: string; descText: string; insertLabel: string } {
  if (targetSectionId && targetSectionTitle) {
    return {
      headingText: t("titleForSection", { section: targetSectionTitle }),
      descText: t("descriptionForSection", { section: targetSectionTitle }),
      insertLabel: t("insertIntoSection", { count: selectedCount, section: targetSectionTitle }),
    };
  }
  return {
    headingText: t("title"),
    descText: t("description"),
    insertLabel: t("insertIntoCv", { count: selectedCount }),
  };
}

export function CrossCvLibraryDialog({
  open,
  onOpenChange,
  currentResumeId,
  targetSectionId = null,
  targetSectionTitle = null,
  initialCategory = "all",
}: CrossCvLibraryDialogProps): React.JSX.Element {
  const t = useTranslations("editor.crossCvPicker");
  const ctrl = useLibraryPickerController(open, currentResumeId, initialCategory, onOpenChange);
  const { headingText, descText, insertLabel } = resolveDialogLabels(
    targetSectionId,
    targetSectionTitle,
    ctrl.selectedIds.size,
    t,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl max-h-[85dvh]">
        <DialogHeader>
          <DialogTitle>{headingText}</DialogTitle>
          <DialogDescription>{descText}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 border-b border-border px-6 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={ctrl.query}
              onChange={(e) => { ctrl.setQuery(e.target.value); }}
              placeholder={t("searchPlaceholder")}
              className="ps-9 pe-8"
            />
            {ctrl.query.length > 0 ? (
              <button
                type="button"
                onClick={() => { ctrl.setQuery(""); }}
                aria-label={t("clearSearchAria")}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          {!ctrl.loading && !ctrl.failed && ctrl.entries.length > 0 ? (
            <FilterPillsBar
              entries={ctrl.entries}
              sourceResumes={ctrl.sourceResumes}
              category={ctrl.category}
              sourceFilter={ctrl.sourceFilter}
              visibleSelectableIds={ctrl.visibleSelectableIds}
              selectedIds={ctrl.selectedIds}
              onCategoryChange={ctrl.setCategory}
              onSourceChange={ctrl.setSourceFilter}
              onSelectAllVisible={() => {
                ctrl.setSelectedIds((prev) => new Set([...prev, ...ctrl.visibleSelectableIds]));
              }}
              onClearSelection={() => { ctrl.setSelectedIds(new Set()); }}
            />
          ) : null}
        </div>

        <DialogPanel>
          <LibraryListPanel
            loading={ctrl.loading}
            failed={ctrl.failed}
            totalEntries={ctrl.entries.length}
            filteredEntries={ctrl.filteredEntries}
            selectedIds={ctrl.selectedIds}
            existingFingerprints={ctrl.existingFingerprints}
            onRetry={ctrl.reload}
            onResetFilters={ctrl.resetFilters}
            onToggleEntry={ctrl.toggleEntry}
          />
        </DialogPanel>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => { onOpenChange(false); }}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={ctrl.selectedIds.size === 0}
            onClick={() => { ctrl.handleInsert(targetSectionId); }}
          >
            {insertLabel}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
