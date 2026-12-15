"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { LibraryCategory, LibraryEntry } from "@/lib/resumes/cross-cv-library";
import { cn } from "@/lib/utils";

const CATEGORY_KEY: Record<
  LibraryCategory,
  "categoryExperience" | "categoryEducation" | "categorySkills" | "categorySummary" | "categoryOther"
> = {
  experience: "categoryExperience",
  education: "categoryEducation",
  skills: "categorySkills",
  summary: "categorySummary",
  other: "categoryOther",
};

interface CrossCvLibraryCardProps {
  entry: LibraryEntry;
  selected: boolean;
  alreadyInResume: boolean;
  onToggle: () => void;
}

export function CrossCvLibraryCard({
  entry,
  selected,
  alreadyInResume,
  onToggle,
}: CrossCvLibraryCardProps): React.JSX.Element {
  const t = useTranslations("editor.crossCvPicker");
  const visibleSources = entry.sources.slice(0, 2);
  const extraCount = entry.sources.length - visibleSources.length;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={cn(
        "civy-press flex w-full items-start gap-3 rounded-xl border p-3.5 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected
          ? "border-primary bg-primary/6"
          : "border-border bg-card hover:border-foreground/25 hover:bg-muted/40",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-sm border transition-colors",
          selected
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input bg-background",
        )}
      >
        {selected ? <Check className="size-3" /> : null}
      </span>

      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-foreground">{entry.title}</span>
          {entry.dateLabel ? (
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {entry.dateLabel}
            </span>
          ) : null}
        </span>

        {entry.subtitle ? (
          <span className="block text-xs font-medium text-muted-foreground">{entry.subtitle}</span>
        ) : null}

        {entry.preview ? (
          <span className="line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
            {entry.preview}
          </span>
        ) : null}

        <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <Badge variant="outline" size="sm">
            {t(CATEGORY_KEY[entry.category])}
          </Badge>
          {visibleSources.map((src) => (
            <Badge key={src.resumeId} variant="secondary" size="sm" className="max-w-44 truncate">
              <FileText className="size-2.5" />
              <span className="truncate">{src.resumeTitle}</span>
            </Badge>
          ))}
          {extraCount > 0 ? (
            <Badge variant="secondary" size="sm">
              {t("moreSources", { count: extraCount })}
            </Badge>
          ) : null}
          {alreadyInResume ? (
            <Badge variant="info" size="sm">
              {t("alreadyInCv")}
            </Badge>
          ) : null}
        </span>
      </span>
    </button>
  );
}
