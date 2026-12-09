"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { WandIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useResumeStore } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import type { Item, StringItem } from "@/types/resume";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
}

function ImproveTextButton({
  text,
  onImproved,
}: {
  text: string;
  onImproved: (nextText: string) => void;
}): React.JSX.Element {
  const [improving, setImproving] = useState(false);
  const locale = useLocale();
  const ta = useTranslations("ai");
  const jobTitle = useResumeStore((state) => state.resume.personal.jobTitle);

  const handleImprove = async (): Promise<void> => {
    if (!text.trim()) return;
    setImproving(true);
    try {
      const res = await fetch("/api/ai/improve-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, locale, jobTitle }),
      });
      const data = (await res.json()) as { error?: string; text?: string };
      if (!res.ok || data.error) {
        const message = data.error ? ta(data.error) || data.error : ta("aiErrorImproveText");
        toastManager.add({ type: "error", title: message });
        return;
      }
      if (data.text) onImproved(data.text);
    } catch {
      toastManager.add({ type: "error", title: ta("aiErrorImproveText") });
    } finally {
      setImproving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => {
        void handleImprove();
      }}
      disabled={improving || !text.trim()}
      className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
    >
      {improving ? (
        <ThinkingOrb state="solving" size={20} aria-label="Improving text" />
      ) : (
        <WandIcon className="size-3" />
      )}
      Improve
    </button>
  );
}

export function StringItemEditor({
  item,
  onUpdate,
  onRemove,
  onDuplicate,
  onToggleVisibility,
}: BaseEditorProps<StringItem>): React.JSX.Element {
  const isDescription = item.type === "description";
  const isLarge = item.type === "heading" || item.type === "sub-heading";
  const charCount = item.value.length;
  const maxChars = RESUME_LIMITS.MAX_TEXT_FIELD;
  const isNearLimit = charCount >= maxChars * 0.9;

  return (
    <div
      className={cn(
        "flex items-start gap-2 p-3 rounded-lg border bg-card item-container transition-opacity",
        !item.visible && "opacity-50",
      )}
    >
      <div className="flex-1 space-y-1">
        {isDescription ? (
          <div>
            <Textarea
              value={item.value}
              onChange={(e) => {
                onUpdate({ value: e.target.value });
              }}
              placeholder={
                "Write your content here.\n\n- Start a line with a dash for bullet points\n1. Start with a number for ordered lists\n[Click here](https://example.com) to add a link\n\nLeave a blank line between paragraphs."
              }
              maxLength={maxChars}
              className="resize-y min-h-[120px] font-mono text-sm"
            />
            <ImproveTextButton
              text={item.value}
              onImproved={(newText) => {
                onUpdate({ value: newText });
              }}
            />
          </div>
        ) : (
          <Input
            value={item.value}
            onChange={(e) => {
              onUpdate({ value: e.target.value });
            }}
            placeholder={`Enter ${item.type}...`}
            maxLength={maxChars}
            size={isLarge ? "default" : "sm"}
          />
        )}
        <div
          className={cn(
            "text-xs text-right",
            isNearLimit ? "text-amber-500" : "text-muted-foreground",
          )}
        >
          {charCount.toLocaleString()} / {maxChars.toLocaleString()}
        </div>
      </div>
      <ItemActions
        visible={item.visible}
        onRemove={onRemove}
        onDuplicate={onDuplicate}
        onToggleVisibility={onToggleVisibility}
        className="flex-shrink-0"
      />
    </div>
  );
}
