"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { WandIcon, XIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useResumeStore } from "@/stores/useResumeStore";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import type { Item, ItemType, TagDisplayStyle, TagsItem } from "@/types/resume";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toastManager } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ItemActions } from "./ItemActions";

interface TagsItemEditorProps {
  item: TagsItem;
  onUpdate: (data: Partial<Item>) => void;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  onMoveUp?: (() => void) | undefined;
  onMoveDown?: (() => void) | undefined;
  onAddItem?: ((type: ItemType) => void) | undefined;
}

type TagDisplayKey = "text" | "badge" | "pill" | "outline" | "soft" | "dot" | "compact" | "block" | "separated";

const TAG_DISPLAY_OPTIONS: { value: TagDisplayStyle; labelKey: TagDisplayKey }[] = [
  { value: "text", labelKey: "text" },
  { value: "badge", labelKey: "badge" },
  { value: "pill", labelKey: "pill" },
  { value: "outline", labelKey: "outline" },
  { value: "soft", labelKey: "soft" },
  { value: "dot", labelKey: "dot" },
  { value: "compact", labelKey: "compact" },
  { value: "block", labelKey: "block" },
  { value: "sep", labelKey: "separated" },
];

function TagsChipInput({
  tags,
  inputValue,
  onInputChange,
  onAddTag,
  onRemoveTag,
  onPopLast,
}: {
  tags: string[];
  inputValue: string;
  onInputChange: (value: string) => void;
  onAddTag: (raw: string) => void;
  onRemoveTag: (index: number) => void;
  onPopLast: () => void;
}): React.JSX.Element {
  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === "Enter") {
      e.preventDefault();
      onAddTag(inputValue);
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      onPopLast();
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5 p-2 min-h-[36px] rounded-lg border bg-background">
      {tags.map((tag, idx) => (
        <span
          key={`${tag}-${String(idx)}`}
          className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs"
        >
          {tag}
          <button
            type="button"
            onClick={() => {
              onRemoveTag(idx);
            }}
            className="hover:text-destructive"
          >
            <XIcon className="size-3" />
          </button>
        </span>
      ))}
      <Input
        value={inputValue}
        onChange={(e) => {
          onInputChange(e.target.value);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          onAddTag(inputValue);
        }}
        placeholder={useTranslations("editor.formEditor")("skillsInputPlaceholder")}
        className="flex-1 min-w-[140px] h-7 border-none bg-transparent px-0 text-xs focus-visible:ring-0"
      />
    </div>
  );
}

async function fetchSuggestedSkills(
  locale: string,
  jobTitle: string | undefined,
  industry: string,
): Promise<{ ok: true; skills: string[] } | { ok: false; errorKey: string }> {
  try {
    const resumeText = serializeResumeToText(useResumeStore.getState().resume);
    const res = await fetch("/api/ai/suggest-skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeText, locale, jobTitle, industry }),
    });
    const data = (await res.json()) as { error?: string; skills?: string[] };
    if (!res.ok || data.error || !data.skills) {
      return { ok: false, errorKey: data.error ?? "aiErrorSuggestSkills" };
    }
    return { ok: true, skills: data.skills };
  } catch {
    return { ok: false, errorKey: "aiErrorSuggestSkills" };
  }
}

function TagDisplaySelect({
  value,
  onChange,
}: {
  value: TagDisplayStyle;
  onChange: (value: TagDisplayStyle) => void;
}): React.JSX.Element {
  const tForm = useTranslations("editor.formEditor");
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground shrink-0">{tForm("display")}</Label>
      <Select value={value} onValueChange={(v) => { if (v) onChange(v); }}>
        <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
        <SelectContent>
          {TAG_DISPLAY_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>{tForm(`tagDisplays.${option.labelKey}`)}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function TagsItemEditor({
  item,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
  onAddItem,
}: TagsItemEditorProps): React.JSX.Element {
  const [inputValue, setInputValue] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const locale = useLocale();
  const tForm = useTranslations("editor.formEditor");
  const ta = useTranslations("ai");
  const jobTitle = useResumeStore((state) => state.resume.personal.jobTitle);
  const industry = useResumeStore((state) => state.resume.metadata.template);

  const addTag = (raw: string): void => {
    const parts = raw.trim().replace(/,$/, "").split(",").map((e) => e.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const existing = item.value.items;
    onUpdate({ value: { ...item.value, items: [...existing, ...parts.filter((e) => !existing.includes(e))] } });
    setInputValue("");
  };

  const handleSuggestSkills = async (): Promise<void> => {
    setSuggesting(true);
    const outcome = await fetchSuggestedSkills(locale, jobTitle, industry);
    setSuggesting(false);
    if (!outcome.ok) {
      toastManager.add({ type: "error", title: ta(outcome.errorKey) || outcome.errorKey });
      return;
    }
    onUpdate({ value: { ...item.value, items: outcome.skills } });
  };

  return (
    <div className={cn("space-y-2 p-2.5 rounded-lg border bg-card item-container transition-opacity", !item.visible && "opacity-50")}>
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{tForm("tags")}</Label>
        <ItemActions
          visible={item.visible}
          onRemove={onRemove}
          onDuplicate={onDuplicate}
          onToggleVisibility={onToggleVisibility}
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
        />
      </div>

      <Input
        value={item.value.name ?? ""}
        onChange={(e) => {
          const nextName = e.target.value;
          onUpdate({ value: nextName ? { ...item.value, name: nextName } : { items: item.value.items, display: item.value.display } });
        }}
        placeholder={tForm("groupNamePlaceholder")}
        size="sm"
      />

      <TagsChipInput
        tags={item.value.items}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onAddTag={addTag}
        onRemoveTag={(idx) => { onUpdate({ value: { ...item.value, items: item.value.items.filter((_, i) => i !== idx) } }); }}
        onPopLast={() => { onUpdate({ value: { ...item.value, items: item.value.items.slice(0, -1) } }); }}
      />

      <button
        type="button"
        onClick={() => { void handleSuggestSkills(); }}
        disabled={suggesting}
        className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg border border-dashed text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
      >
        {suggesting ? <ThinkingOrb state="solving" size={20} aria-label={tForm("suggestingSkillsAria")} /> : <WandIcon className="size-3" />}
        {ta("suggestSkills")}
      </button>

      <TagDisplaySelect value={item.value.display} onChange={(display) => { onUpdate({ value: { ...item.value, display } }); }} />

      {onAddItem ? (
        <button
          type="button"
          onClick={() => { onAddItem("tags"); }}
          className="w-full rounded-lg border border-dashed py-1.5 text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
        >
          {tForm("addGroup")}
        </button>
      ) : null}
    </div>
  );
}
