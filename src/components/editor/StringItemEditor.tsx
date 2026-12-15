"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckIcon, ListIcon, RotateCcwIcon, WandIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useResumeStore } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import type { Item, StringItem } from "@/types/resume";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ItemActions } from "./ItemActions";

export interface BaseEditorProps<TItem extends Item> {
  item: TItem;
  t: (key: string) => string;
  onUpdate: (data: Partial<Item>) => void;
  onRemove: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onToggleVisibility: (e: React.MouseEvent) => void;
  onMoveUp?: (() => void) | undefined;
  onMoveDown?: (() => void) | undefined;
}

function handleBulletEnter(
  event: React.KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  onChange: (next: string) => void,
): void {
  if (event.key !== "Enter" || event.shiftKey) return;
  const el = event.currentTarget;
  const pos = el.selectionStart;
  const end = el.selectionEnd;
  if (pos !== end) return;

  const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
  const currentLine = value.slice(lineStart, pos);
  if (/^\s*-\s*$/.test(currentLine)) {
    event.preventDefault();
    const next = value.slice(0, lineStart) + value.slice(pos);
    onChange(next);
    requestAnimationFrame(() => { el.setSelectionRange(lineStart, lineStart); });
    return;
  }
  if (/^\s*-\s+\S/.test(currentLine)) {
    event.preventDefault();
    const insert = "\n- ";
    const next = value.slice(0, pos) + insert + value.slice(pos);
    onChange(next);
    requestAnimationFrame(() => { el.setSelectionRange(pos + insert.length, pos + insert.length); });
  }
}

function SuggestionDiffBox({
  suggestion,
  onAccept,
  onDiscard,
}: {
  suggestion: string;
  onAccept: () => void;
  onDiscard: () => void;
}): React.JSX.Element {
  const tForm = useTranslations("editor.formEditor");
  return (
    <div className="mt-2 rounded-lg border border-primary/35 bg-primary/5 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-primary">{tForm("suggestedRewrite")}</span>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="outline" onClick={onDiscard}>
            <RotateCcwIcon className="size-3" />
            {tForm("keepOriginal")}
          </Button>
          <Button size="xs" onClick={onAccept}>
            <CheckIcon className="size-3" />
            {tForm("apply")}
          </Button>
        </div>
      </div>
      <p className="text-xs whitespace-pre-wrap text-foreground leading-relaxed">{suggestion}</p>
    </div>
  );
}

function DescriptionField({
  value,
  maxChars,
  onChange,
}: {
  value: string;
  maxChars: number;
  onChange: (next: string) => void;
}): React.JSX.Element {
  const [improving, setImproving] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const locale = useLocale();
  const ta = useTranslations("ai");
  const jobTitle = useResumeStore((state) => state.resume.personal.jobTitle);

  const tForm = useTranslations("editor.formEditor");
  const handleImprove = async (): Promise<void> => {
    if (!value.trim()) return;
    setImproving(true);
    try {
      const res = await fetch("/api/ai/improve-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value, locale, jobTitle }),
      });
      const data = (await res.json()) as { error?: string; text?: string };
      if (!res.ok || data.error || !data.text) {
        toastManager.add({
          type: "error",
          title: data.error ? ta(data.error) || data.error : ta("aiErrorImproveText"),
        });
        return;
      }
      setSuggestion(data.text);
    } catch {
      toastManager.add({ type: "error", title: ta("aiErrorImproveText") });
    } finally {
      setImproving(false);
    }
  };

  const handleAddBullet = (): void => {
    const trimmed = value.trimEnd();
    onChange(trimmed ? `${trimmed}\n- ` : "- ");
  };

  return (
    <div>
      <Textarea
        value={value}
        onChange={(e) => { onChange(e.target.value); }}
        onKeyDown={(e) => { handleBulletEnter(e, value, onChange); }}
        placeholder={tForm("descriptionPlaceholder")}
        maxLength={maxChars}
        className="resize-y min-h-[108px] font-sans text-sm leading-relaxed"
      />
      <div className="mt-1.5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => { void handleImprove(); }}
          disabled={improving || !value.trim()}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors disabled:opacity-45"
        >
          {improving ? <ThinkingOrb state="solving" size={20} aria-label={tForm("improvingTextAria")} /> : <WandIcon className="size-3" />}
          {tForm("improve")}
        </button>
        <button
          type="button"
          onClick={handleAddBullet}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ListIcon className="size-3" />
          {tForm("bullet")}
        </button>
      </div>
      {suggestion ? (
        <SuggestionDiffBox
          suggestion={suggestion}
          onAccept={() => {
            onChange(suggestion);
            setSuggestion(null);
          }}
          onDiscard={() => { setSuggestion(null); }}
        />
      ) : null}
    </div>
  );
}

export function StringItemEditor({
  item,
  t,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
}: BaseEditorProps<StringItem>): React.JSX.Element {
  const tForm = useTranslations("editor.formEditor");
  const isDescription = item.type === "description";
  const isLarge = item.type === "heading" || item.type === "sub-heading";
  const charCount = item.value.length;
  const maxChars = RESUME_LIMITS.MAX_TEXT_FIELD;
  const showCounter = charCount >= maxChars * 0.8;
  const isNearLimit = charCount >= maxChars * 0.92;

  return (
    <div
      className={cn(
        "flex items-start gap-2 p-3 rounded-lg border border-border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex-1 space-y-1">
        {isDescription ? (
          <DescriptionField
            value={item.value}
            maxChars={maxChars}
            onChange={(next) => { onUpdate({ value: next }); }}
          />
        ) : (
          <Input
            value={item.value}
            onChange={(e) => { onUpdate({ value: e.target.value }); }}
            placeholder={
              item.type === "sub-heading"
                ? tForm("subtitlePlaceholder")
                : tForm("enterFieldPlaceholder", { type: t(`types.${item.type}`) })
            }
            maxLength={maxChars}
            size={isLarge ? "default" : "sm"}
          />
        )}
        {showCounter ? (
          <div className={cn("text-xs text-end tabular-nums", isNearLimit ? "text-destructive" : "text-muted-foreground")}>
            {charCount.toLocaleString()} / {maxChars.toLocaleString()}
          </div>
        ) : null}
      </div>
      <ItemActions
        visible={item.visible}
        onRemove={onRemove}
        onDuplicate={onDuplicate}
        onToggleVisibility={onToggleVisibility}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        className="shrink-0"
      />
    </div>
  );
}
