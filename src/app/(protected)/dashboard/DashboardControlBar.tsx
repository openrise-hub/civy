"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { Search, LayoutGrid, List as ListIcon, CheckSquare, X } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";

export type SortOption = "updated_desc" | "updated_asc" | "title_asc" | "title_desc";

export function DashboardControlBar({
  heading,
  count,
  view,
  onViewChange,
  isSelectionMode,
  onToggleSelection,
  searchQuery,
  onSearchChange,
  searchInputRef,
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
  searchInputRef: React.RefObject<HTMLInputElement | null>;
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
            ref={searchInputRef}
            type="search"
            aria-label={t("searchPlaceholder")}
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
