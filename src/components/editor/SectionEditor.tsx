"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { CalendarIcon, TypeIcon } from "lucide-react";
import { useResumeStore } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import { isStringItem } from "@/lib/resume-helpers";
import type { Item, ItemType, Section } from "@/types/resume";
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
}

const TOOLBAR_ITEMS: { type: ItemType; tooltip: string; label: string; isDate?: boolean }[] = [
  { type: "heading", tooltip: "Heading", label: "Heading" },
  { type: "sub-heading", tooltip: "Subtitle", label: "Subtitle" },
  { type: "description", tooltip: "Description", label: "Text" },
  { type: "date-range", tooltip: "Date Range", label: "Dates", isDate: true },
  { type: "tags", tooltip: "Tags", label: "Tags" },
];

function ItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onAddItem,
}: {
  item: Item;
  t: (key: string) => string;
  onUpdate: (data: Partial<Item>) => void;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  onAddItem?: (type: ItemType) => void;
}): React.JSX.Element {
  const shared = { t, onUpdate, onRemove, onDuplicate, onToggleVisibility };
  if (isStringItem(item)) {
    return <StringItemEditor item={item} {...shared} />;
  }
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
  onAdd,
  disabled,
}: {
  onAdd: (type: ItemType) => void;
  disabled?: boolean;
}): React.JSX.Element {
  if (disabled) {
    return (
      <div className="p-3 rounded-lg border border-dashed bg-muted/30 text-center text-sm text-muted-foreground">
        Maximum {RESUME_LIMITS.MAX_ITEMS_PER_SECTION} items reached
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-1 p-1.5 rounded-lg border border-dashed bg-muted/30 add-item-toolbar">
      {TOOLBAR_ITEMS.map((entry) => (
        <button
          key={entry.type}
          type="button"
          onClick={() => onAdd(entry.type)}
          data-tooltip={entry.tooltip}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {entry.isDate ? <CalendarIcon className="size-3.5" /> : <TypeIcon className="size-3.5" />}
          {entry.label}
        </button>
      ))}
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
    if (focusable) setTimeout(() => focusable.focus(), 0);
    return;
  }

  const toolbarBtn = container.parentElement?.querySelector<HTMLElement>(".add-item-toolbar button");
  if (toolbarBtn) setTimeout(() => toolbarBtn.focus(), 0);
}

export function SectionEditor({ section }: SectionEditorProps): React.JSX.Element {
  const tEditor = useTranslations("editor");
  const addItem = useResumeStore((state) => state.addItem);
  const updateItem = useResumeStore((state) => state.updateItem);
  const removeItem = useResumeStore((state) => state.removeItem);

  const canAdd = section.content.items.length < RESUME_LIMITS.MAX_ITEMS_PER_SECTION;

  const handleRemoveItem = (itemId: string, e: React.MouseEvent): void => {
    if (e.currentTarget instanceof HTMLElement) {
      restoreFocusAfterItemRemoval(e.currentTarget);
    }
    removeItem(section.id, itemId);
  };

  return (
    <div
      className="space-y-3 p-3"
      onFocusCapture={() => useResumeStore.getState().setActiveSectionId(section.id)}
    >
      {section.content.items.map((item) => (
        <ItemEditor
          key={item.id}
          item={item}
          t={tEditor}
          onUpdate={(data) => updateItem(section.id, item.id, data)}
          onRemove={(e) => handleRemoveItem(item.id, e)}
          onDuplicate={() => useResumeStore.getState().duplicateItem(section.id, item.id)}
          onToggleVisibility={() => updateItem(section.id, item.id, { visible: !item.visible })}
          onAddItem={(type) => addItem(section.id, type)}
        />
      ))}

      <AddItemToolbar onAdd={(type) => addItem(section.id, type)} disabled={!canAdd} />
    </div>
  );
}
