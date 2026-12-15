"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { AlertCircle, BookCopy, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CrossCvLibrary, LibraryCategory, LibraryEntry } from "@/lib/resumes/cross-cv-library";
import { cn } from "@/lib/utils";
import { CrossCvLibraryCard } from "./CrossCvLibraryCard";

export type CategoryFilter = LibraryCategory | "all";

const CATEGORY_ORDER: LibraryCategory[] = [
  "experience",
  "education",
  "skills",
  "summary",
  "other",
];

const CATEGORY_LABEL_KEY: Record<
  CategoryFilter,
  | "categoryAll"
  | "categoryExperience"
  | "categoryEducation"
  | "categorySkills"
  | "categorySummary"
  | "categoryOther"
> = {
  all: "categoryAll",
  experience: "categoryExperience",
  education: "categoryEducation",
  skills: "categorySkills",
  summary: "categorySummary",
  other: "categoryOther",
};

function SourceResumeFilterRow({
  sourceResumes,
  sourceFilter,
  onSourceChange,
}: {
  sourceResumes: CrossCvLibrary["sourceResumes"];
  sourceFilter: string;
  onSourceChange: (next: string) => void;
}): React.JSX.Element | null {
  const t = useTranslations("editor.crossCvPicker");
  if (sourceResumes.length <= 1) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => { onSourceChange("all"); }}
        className={cn(
          "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
          sourceFilter === "all"
            ? "bg-muted text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {t("allCvs")}
      </button>
      {sourceResumes.map((src) => (
        <button
          key={src.id}
          type="button"
          onClick={() => { onSourceChange(src.id); }}
          className={cn(
            "max-w-44 truncate rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
            sourceFilter === src.id
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {src.title}
        </button>
      ))}
    </div>
  );
}

export function FilterPillsBar({
  entries,
  sourceResumes,
  category,
  sourceFilter,
  visibleSelectableIds,
  selectedIds,
  onCategoryChange,
  onSourceChange,
  onSelectAllVisible,
  onClearSelection,
}: {
  entries: LibraryEntry[];
  sourceResumes: CrossCvLibrary["sourceResumes"];
  category: CategoryFilter;
  sourceFilter: string;
  visibleSelectableIds: string[];
  selectedIds: Set<string>;
  onCategoryChange: (next: CategoryFilter) => void;
  onSourceChange: (next: string) => void;
  onSelectAllVisible: () => void;
  onClearSelection: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.crossCvPicker");
  const availableCategories = CATEGORY_ORDER.filter((cat) =>
    entries.some((entry) => entry.category === cat),
  );
  const categories: CategoryFilter[] = ["all", ...availableCategories];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => { onCategoryChange(cat); }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {t(CATEGORY_LABEL_KEY[cat])}
            </button>
          );
        })}
      </div>

      <SourceResumeFilterRow
        sourceResumes={sourceResumes}
        sourceFilter={sourceFilter}
        onSourceChange={onSourceChange}
      />

      {visibleSelectableIds.length > 0 || selectedIds.size > 0 ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
          <span>{t("selectedCount", { count: selectedIds.size })}</span>
          <div className="flex items-center gap-2">
            {visibleSelectableIds.length > 0 ? (
              <button
                type="button"
                onClick={onSelectAllVisible}
                className="font-medium text-primary hover:underline"
              >
                {t("selectAllVisible")}
              </button>
            ) : null}
            {selectedIds.size > 0 ? (
              <button
                type="button"
                onClick={onClearSelection}
                className="font-medium text-muted-foreground hover:text-foreground"
              >
                {t("clearSelection")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LibraryEmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground leading-relaxed">{description}</p>
      {actionLabel && onAction ? (
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function LibraryListPanel({
  loading,
  failed,
  totalEntries,
  filteredEntries,
  selectedIds,
  existingFingerprints,
  onRetry,
  onResetFilters,
  onToggleEntry,
}: {
  loading: boolean;
  failed: boolean;
  totalEntries: number;
  filteredEntries: LibraryEntry[];
  selectedIds: Set<string>;
  existingFingerprints: Set<string>;
  onRetry: () => void;
  onResetFilters: () => void;
  onToggleEntry: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.crossCvPicker");

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (failed) {
    return (
      <LibraryEmptyState
        icon={<AlertCircle className="size-5 text-destructive" />}
        title={t("errorTitle")}
        description={t("description")}
        actionLabel={t("retry")}
        onAction={onRetry}
      />
    );
  }

  if (totalEntries === 0) {
    return (
      <LibraryEmptyState
        icon={<BookCopy className="size-5" />}
        title={t("emptyNoOtherCvsTitle")}
        description={t("emptyNoOtherCvsDesc")}
      />
    );
  }

  if (filteredEntries.length === 0) {
    return (
      <LibraryEmptyState
        icon={<Search className="size-5" />}
        title={t("emptyNoMatchesTitle")}
        description={t("emptyNoMatchesDesc")}
        actionLabel={t("resetFilters")}
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div className="space-y-2">
      {filteredEntries.map((entry) => (
        <CrossCvLibraryCard
          key={entry.id}
          entry={entry}
          selected={selectedIds.has(entry.id)}
          alreadyInResume={existingFingerprints.has(entry.fingerprint)}
          onToggle={() => { onToggleEntry(entry.id); }}
        />
      ))}
    </div>
  );
}
