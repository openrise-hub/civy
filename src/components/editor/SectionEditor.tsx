"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { BookCopy, BriefcaseIcon, CalendarIcon, GraduationCapIcon, TypeIcon } from "lucide-react";
import { useResumeStore } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import { isStringItem } from "@/lib/resume-helpers";
import type { Item, ItemType, Section } from "@/types/resume";
import { toastManager } from "@/components/ui/toast";
import {
  DateRangeItemEditor,
  ImageItemEditor,
  LinkItemEditor,
  RatingItemEditor,
  SeparatorItemEditor,
  StringItemEditor,
} from "./ItemEditors";
import { TagsItemEditor } from "./TagsItemEditor";

interface SectionEditorProps {
  section: Section;
  onImportFromLibrary?: (() => void) | undefined;
}

const TOOLBAR_ITEMS: { type: ItemType; labelKey: string; isDate?: boolean }[] = [
  { type: "heading", labelKey: "toolbarHeading" },
  { type: "sub-heading", labelKey: "toolbarSubtitle" },
  { type: "description", labelKey: "toolbarText" },
  { type: "date-range", labelKey: "toolbarDates", isDate: true },
  { type: "tags", labelKey: "toolbarTags" },
];

function detectEntryPreset(title: string): "experience" | "education" | null {
  const lower = title.toLowerCase();
  if (lower.includes("educat") || lower.includes("academic") || lower.includes("school")) {
    return "education";
  }
  if (lower.includes("exper") || lower.includes("work") || lower.includes("employ") || lower.includes("career")) {
    return "experience";
  }
  return null;
}

function ItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
  onAddItem,
}: {
  item: Item;
  t: (key: string) => string;
  onUpdate: (data: Partial<Item>) => void;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  onMoveUp?: (() => void) | undefined;
  onMoveDown?: (() => void) | undefined;
  onAddItem?: (type: ItemType) => void;
}): React.JSX.Element {
  const shared = { t, onUpdate, onRemove, onDuplicate, onToggleVisibility, onMoveUp, onMoveDown };
  if (isStringItem(item)) return <StringItemEditor item={item} {...shared} />;
  switch (item.type) {
    case "date-range":
      return <DateRangeItemEditor item={item} {...shared} />;
    case "link":
      return <LinkItemEditor item={item} {...shared} />;
    case "rating":
      return <RatingItemEditor item={item} {...shared} />;
    case "image":
      return <ImageItemEditor item={item} {...shared} />;
    case "separator":
      return <SeparatorItemEditor item={item} {...shared} />;
    case "tags":
      return <TagsItemEditor item={item} {...shared} onAddItem={onAddItem} />;
  }
}

function AddItemToolbar({
  entryPreset,
  onAdd,
  onAddGrouped,
  onImportFromLibrary,
  disabled,
}: {
  entryPreset: "experience" | "education" | null;
  onAdd: (type: ItemType) => void;
  onAddGrouped: (kind: "experience" | "education") => void;
  onImportFromLibrary?: (() => void) | undefined;
  disabled?: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");

  if (disabled) {
    return (
      <div className="p-3 rounded-lg border border-dashed border-border bg-muted/30 text-center text-xs text-muted-foreground">
        {t("maxItemsReached", { max: RESUME_LIMITS.MAX_ITEMS_PER_SECTION })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entryPreset ? (
        <button
          type="button"
          onClick={() => { onAddGrouped(entryPreset); }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-primary/35 bg-primary/5 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
        >
          {entryPreset === "education" ? <GraduationCapIcon className="size-3.5" /> : <BriefcaseIcon className="size-3.5" />}
          {entryPreset === "education" ? t("addDegreeSchool") : t("addRolePosition")}
        </button>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-lg border border-dashed border-border bg-muted/25 add-item-toolbar">
        {TOOLBAR_ITEMS.map((entry) => (
          <button
            key={entry.type}
            type="button"
            onClick={() => { onAdd(entry.type); }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            {entry.isDate ? <CalendarIcon className="size-3.5" /> : <TypeIcon className="size-3.5" />}
            {t(entry.labelKey)}
          </button>
        ))}
        {onImportFromLibrary ? (
          <button
            type="button"
            onClick={onImportFromLibrary}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
          >
            <BookCopy className="size-3.5" />
            {t("importFromOtherCvs")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function restoreFocusAfterItemRemoval(target: HTMLElement): void {
  const container = target.closest(".item-container");
  if (!container) return;

  const nextFocus = container.nextElementSibling ?? container.previousElementSibling;
  if (nextFocus?.classList.contains("item-container")) {
    const focusable = nextFocus.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable) setTimeout(() => { focusable.focus(); }, 0);
    return;
  }

  const toolbarBtn = container.parentElement?.querySelector<HTMLElement>(".add-item-toolbar button");
  if (toolbarBtn) setTimeout(() => { toolbarBtn.focus(); }, 0);
}

export function SectionEditor({ section, onImportFromLibrary }: SectionEditorProps): React.JSX.Element {
  const tEditor = useTranslations("editor");
  const addItem = useResumeStore((state) => state.addItem);
  const addGroupedEntry = useResumeStore((state) => state.addGroupedEntry);
  const updateItem = useResumeStore((state) => state.updateItem);
  const removeItem = useResumeStore((state) => state.removeItem);
  const reorderItems = useResumeStore((state) => state.reorderItems);

  const items = section.content.items;
  const canAdd = items.length < RESUME_LIMITS.MAX_ITEMS_PER_SECTION;
  const entryPreset = detectEntryPreset(section.title);

  const handleRemoveItem = (itemId: string, e: React.MouseEvent): void => {
    if (e.currentTarget instanceof HTMLElement) restoreFocusAfterItemRemoval(e.currentTarget);
    removeItem(section.id, itemId);
    toastManager.add({
      type: "info",
      title: tEditor("formEditor.itemRemoved"),
      actionProps: {
        children: tEditor("formEditor.undo"),
        onClick: () => { useResumeStore.getState().undo(); },
      },
    });
  };

  return (
    <div
      className="space-y-2.5 p-3"
      onFocusCapture={() => { useResumeStore.getState().setActiveSectionId(section.id); }}
    >
      {items.map((item, idx) => {
        const prevItem = idx > 0 ? items[idx - 1] : undefined;
        const nextItem = idx < items.length - 1 ? items[idx + 1] : undefined;
        return (
          <ItemEditor
            key={item.id}
            item={item}
            t={tEditor}
            onUpdate={(data) => { updateItem(section.id, item.id, data); }}
            onRemove={(e) => { handleRemoveItem(item.id, e); }}
            onDuplicate={() => { useResumeStore.getState().duplicateItem(section.id, item.id); }}
            onToggleVisibility={() => { updateItem(section.id, item.id, { visible: !item.visible }); }}
            onMoveUp={prevItem ? () => { reorderItems(section.id, item.id, prevItem.id); } : undefined}
            onMoveDown={nextItem ? () => { reorderItems(section.id, item.id, nextItem.id); } : undefined}
            onAddItem={(type) => { addItem(section.id, type); }}
          />
        );
      })}

      <AddItemToolbar
        entryPreset={entryPreset}
        onAdd={(type) => { addItem(section.id, type); }}
        onAddGrouped={(kind) => { addGroupedEntry(section.id, kind); }}
        onImportFromLibrary={onImportFromLibrary}
        disabled={!canAdd}
      />
    </div>
  );
}
