"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { History, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toastManager } from "@/components/ui/toast";
import {
  addCareerMemoryAction,
  deleteCareerMemoryAction,
} from "@/lib/ledger/ledger-actions";
import type { CareerEntry, CareerMemory } from "@/lib/ledger/ledger-schema";

interface MemoryLogPanelProps {
  entries: CareerEntry[];
  memories: CareerMemory[];
  onMemoryAdded: (memory: CareerMemory) => void;
  onMemoryDeleted: (memoryId: string) => void;
}

function MemoryTimelineList({
  memories,
  entryTitleMap,
  onDelete,
}: {
  memories: CareerMemory[];
  entryTitleMap: Map<string, string>;
  onDelete: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("ledger.memories");

  if (memories.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
        {t("empty")}
      </p>
    );
  }

  return (
    <div className="space-y-2 max-h-80 overflow-y-auto pe-1">
      {memories.map((memory) => {
        const linkedTitle = memory.entryId ? entryTitleMap.get(memory.entryId) : undefined;
        return (
          <div
            key={memory.id}
            className="rounded-lg border border-border bg-muted/25 p-3 text-xs space-y-1.5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-foreground leading-relaxed whitespace-pre-line">{memory.note}</p>
              <button
                type="button"
                onClick={() => { onDelete(memory.id); }}
                aria-label={t("deleteAria")}
                className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              <Badge variant="outline" size="sm">
                {t(`sources.${memory.source}`)}
              </Badge>
              {linkedTitle ? (
                <Badge variant="secondary" size="sm">
                  {linkedTitle}
                </Badge>
              ) : null}
              <span>{new Date(memory.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function useMemoryComposer(
  onMemoryAdded: (memory: CareerMemory) => void,
  onMemoryDeleted: (id: string) => void,
) {
  const t = useTranslations("ledger.memories");
  const [note, setNote] = useState("");
  const [linkedEntryId, setLinkedEntryId] = useState("none");
  const [tagsText, setTagsText] = useState("");
  const [pending, startTransition] = useTransition();

  const handleLog = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!note.trim()) return;
    startTransition(async () => {
      const tags = tagsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15);
      const res = await addCareerMemoryAction({
        entryId: linkedEntryId === "none" ? null : linkedEntryId,
        note: note.trim(),
        source: "manual",
        tags,
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("addError") });
        return;
      }
      onMemoryAdded(res.memory);
      setNote("");
      setTagsText("");
      toastManager.add({ type: "success", title: t("addedToast") });
    });
  };

  const handleDelete = (id: string): void => {
    void deleteCareerMemoryAction(id).then((res) => {
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("deleteError") });
        return;
      }
      onMemoryDeleted(id);
    });
  };

  return { note, setNote, linkedEntryId, setLinkedEntryId, tagsText, setTagsText, pending, handleLog, handleDelete };
}

export function MemoryLogPanel({
  entries,
  memories,
  onMemoryAdded,
  onMemoryDeleted,
}: MemoryLogPanelProps): React.JSX.Element {
  const t = useTranslations("ledger.memories");
  const state = useMemoryComposer(onMemoryAdded, onMemoryDeleted);
  const entryTitleMap = new Map(entries.map((entry) => [entry.id, entry.title]));
  const selectedLabel =
    state.linkedEntryId === "none" ? t("unlinked") : (entryTitleMap.get(state.linkedEntryId) ?? t("unlinked"));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={state.handleLog} className="space-y-2.5">
          <textarea
            rows={3}
            value={state.note}
            onChange={(e) => { state.setNote(e.target.value); }}
            placeholder={t("notePlaceholder")}
            maxLength={4000}
            disabled={state.pending}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/24"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Select
              value={state.linkedEntryId}
              onValueChange={(val: string | null) => { if (val) state.setLinkedEntryId(val); }}
              modal={false}
            >
              <SelectTrigger aria-label={t("linkEntryLabel")}>
                <SelectValue className="truncate">{selectedLabel}</SelectValue>
              </SelectTrigger>
              <SelectPopup>
                <SelectItem value="none">{t("unlinked")}</SelectItem>
                {entries.map((entry) => (
                  <SelectItem key={entry.id} value={entry.id}>
                    {entry.title}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
            <Input
              value={state.tagsText}
              onChange={(e) => { state.setTagsText(e.target.value); }}
              placeholder={t("tagsPlaceholder")}
              maxLength={200}
              disabled={state.pending}
            />
          </div>
          <Button type="submit" size="sm" variant="outline" disabled={state.pending || !state.note.trim()}>
            <Plus className="size-3.5" />
            <span>{state.pending ? t("logging") : t("logButton")}</span>
          </Button>
        </form>

        <MemoryTimelineList memories={memories} entryTitleMap={entryTitleMap} onDelete={state.handleDelete} />
      </CardContent>
    </Card>
  );
}
