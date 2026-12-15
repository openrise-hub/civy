"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  GripVertical,
  TrashIcon,
  WandIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useResumeStore } from "@/stores/useResumeStore";
import { isStringItem } from "@/lib/resume-helpers";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import type { Section, StringItem } from "@/types/resume";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { SectionEditor } from "./SectionEditor";

interface SortableSectionCardProps {
  section: Section;
  isExpanded: boolean;
  t: (key: string) => string;
  onToggleExpand: () => void;
  onUpdateTitle: (sectionId: string, title: string) => void;
  onToggleVisibility: (sectionId: string) => void;
  onRemove: (sectionId: string, e: React.MouseEvent) => void;
  onFocus: (sectionId: string) => void;
  onImportFromLibrary?: ((section: Section) => void) | undefined;
}

async function improveSummaryItem(
  sectionId: string,
  firstItem: StringItem,
  locale: string,
  jobTitle: string | undefined,
  updateItem: (sectionId: string, itemId: string, data: Partial<StringItem>) => void,
): Promise<string | null> {
  const resumeText = serializeResumeToText(useResumeStore.getState().resume);
  const res = await fetch("/api/ai/improve-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentSummary: firstItem.value, resumeText, locale, jobTitle }),
  });
  const data = (await res.json()) as { error?: string; summary?: string };
  if (!res.ok || data.error) return data.error ?? "aiErrorImproveSummary";
  if (data.summary) updateItem(sectionId, firstItem.id, { value: data.summary });
  return null;
}

async function improveDescriptionItems(
  section: Section,
  descItems: StringItem[],
  locale: string,
  jobTitle: string | undefined,
  updateItem: (sectionId: string, itemId: string, data: Partial<StringItem>) => void,
): Promise<string | null> {
  const res = await fetch("/api/ai/improve-section", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: descItems.map((entry) => entry.value),
      sectionType: section.title,
      locale,
      jobTitle,
    }),
  });
  const data = (await res.json()) as { error?: string; items?: string[] };
  if (!res.ok || data.error) return data.error ?? "aiErrorImproveSection";
  if (Array.isArray(data.items)) {
    data.items.forEach((rewritten, idx) => {
      const target = descItems[idx];
      if (target && rewritten) updateItem(section.id, target.id, { value: rewritten });
    });
  }
  return null;
}

function SectionCardActions({
  visible,
  isExpanded,
  improving,
  t,
  onImprove,
  onToggleVisibility,
  onRemove,
  onToggleExpand,
}: {
  visible: boolean;
  isExpanded: boolean;
  improving: boolean;
  t: (key: string) => string;
  onImprove: () => void;
  onToggleVisibility: () => void;
  onRemove: (e: React.MouseEvent) => void;
  onToggleExpand: () => void;
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onImprove}
        disabled={improving}
        className="text-muted-foreground hover:text-primary t-tt"
        data-tooltip={t("formEditor.improveSection")}
      >
        {improving ? (
          <ThinkingOrb state="solving" size={20} aria-label={t("formEditor.improvingSectionAria")} />
        ) : (
          <WandIcon className="size-4" />
        )}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggleVisibility}
        className="text-muted-foreground hover:text-primary t-tt"
        data-tooltip={visible ? t("formEditor.hideSection") : t("formEditor.showSection")}
      >
        {visible ? <EyeIcon className="size-4" /> : <EyeOffIcon className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        className="text-muted-foreground hover:text-destructive t-tt"
        data-tooltip={t("formEditor.removeSection")}
      >
        <TrashIcon className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggleExpand}
        className="text-muted-foreground hover:text-foreground t-tt"
        data-tooltip={isExpanded ? t("formEditor.collapseSection") : t("formEditor.expandSection")}
      >
        <span className="t-acc-chevron">
          <ChevronDownIcon className="size-4" />
        </span>
      </Button>
    </div>
  );
}

async function runSectionImprovement(
  section: Section,
  locale: string,
  jobTitle: string | undefined,
  updateItem: (sectionId: string, itemId: string, data: Partial<StringItem>) => void,
): Promise<string | null> {
  const descItems = section.content.items.filter(
    (item): item is StringItem =>
      isStringItem(item) && item.type === "description" && item.visible,
  );
  const firstItem = descItems[0];
  if (!firstItem) return null;

  try {
    const isSummary = section.title.toLowerCase().includes("summary");
    return isSummary
      ? await improveSummaryItem(section.id, firstItem, locale, jobTitle, updateItem)
      : await improveDescriptionItems(section, descItems, locale, jobTitle, updateItem);
  } catch {
    return "aiErrorImproveSection";
  }
}

export function SortableSectionCard({
  section,
  isExpanded,
  t,
  onToggleExpand,
  onUpdateTitle,
  onToggleVisibility,
  onRemove,
  onFocus,
  onImportFromLibrary,
}: SortableSectionCardProps): React.JSX.Element {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });

  const [improving, setImproving] = useState(false);
  const locale = useLocale();
  const ta = useTranslations("ai");
  const jobTitle = useResumeStore((s) => s.resume.personal.jobTitle);
  const updateItem = useResumeStore((s) => s.updateItem);

  const handleImproveSection = async (): Promise<void> => {
    setImproving(true);
    const errorKey = await runSectionImprovement(section, locale, jobTitle, updateItem);
    setImproving(false);
    if (errorKey) toastManager.add({ type: "error", title: ta(errorKey) || errorKey });
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 50 : 1,
      }}
      className={cn("relative section-container", isDragging && "shadow-lg")}
    >
      <Card
        className={cn("t-acc min-w-0 overflow-hidden", !section.visible && "opacity-60")}
        data-open={isExpanded ? "true" : "false"}
      >
        <CardHeader className="pb-3 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <div
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing shrink-0 text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted"
              role="button"
              tabIndex={0}
              aria-label={t("a11y.dragReorderSection")}
            >
              <GripVertical className="size-4" />
            </div>
            <Input
              value={section.title}
              onChange={(e) => { onUpdateTitle(section.id, e.target.value); }}
              onFocus={() => { onFocus(section.id); }}
              className="min-w-0 flex-1 text-sm sm:text-base font-semibold border-none bg-transparent px-0 focus-visible:ring-0"
              placeholder={t("placeholders.untitledSection")}
            />
            <SectionCardActions
              visible={section.visible}
              isExpanded={isExpanded}
              improving={improving}
              t={t}
              onImprove={() => { void handleImproveSection(); }}
              onToggleVisibility={() => { onToggleVisibility(section.id); }}
              onRemove={(e) => { onRemove(section.id, e); }}
              onToggleExpand={onToggleExpand}
            />
          </div>
        </CardHeader>
        <div className="t-acc-panel">
          <div className="t-acc-panel-inner">
            <CardContent className="p-0 border-t">
              <SectionEditor
                section={section}
                onImportFromLibrary={onImportFromLibrary ? () => { onImportFromLibrary(section); } : undefined}
              />
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  );
}
