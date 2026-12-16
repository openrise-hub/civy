"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { BookMarked, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toastManager } from "@/components/ui/toast";
import {
  deleteCareerEntryAction,
  syncLedgerFromResumesAction,
} from "@/lib/ledger/ledger-actions";
import type { CareerEntry, CareerLedger, CareerMemory } from "@/lib/ledger/ledger-schema";
import { CareerEntryDialog } from "./CareerEntryDialog";
import { CompileRoleCard } from "./CompileRoleCard";
import { MemoryLogPanel } from "./MemoryLogPanel";

function formatEntrySubtitle(entry: CareerEntry, presentLabel: string): string {
  const dateLabel =
    entry.dateStart || entry.dateEnd
      ? `${entry.dateStart || "?"} - ${entry.dateEnd || presentLabel}`
      : "";
  return [entry.organization, dateLabel].filter(Boolean).join(" · ");
}

function EntryBadgeRow({
  entry,
  memoryCount,
}: {
  entry: CareerEntry;
  memoryCount: number;
}): React.JSX.Element | null {
  const t = useTranslations("ledger");
  const hasBadges = entry.tags.length > 0 || entry.metrics.length > 0 || memoryCount > 0;
  if (!hasBadges) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
      {entry.metrics.map((metric) => (
        <Badge key={metric} variant="success" size="sm">
          {metric}
        </Badge>
      ))}
      {entry.tags.slice(0, 6).map((tag) => (
        <Badge key={tag} variant="secondary" size="sm">
          {tag}
        </Badge>
      ))}
      {memoryCount > 0 ? (
        <Badge variant="info" size="sm">
          {t("memoriesCount", { count: memoryCount })}
        </Badge>
      ) : null}
    </div>
  );
}

function EntryItemCard({
  entry,
  memoryCount,
  onEdit,
  onDelete,
}: {
  entry: CareerEntry;
  memoryCount: number;
  onEdit: (entry: CareerEntry) => void;
  onDelete: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("ledger");
  const subtitle = formatEntrySubtitle(entry, t("present"));

  return (
    <Card className="border-border">
      <CardContent className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" size="sm">
                {t(`kinds.${entry.kind}`)}
              </Badge>
              <h3 className="text-sm font-semibold text-foreground">{entry.title}</h3>
            </div>
            {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => { onEdit(entry); }}
              aria-label={t("editEntryAria")}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => { onDelete(entry.id); }}
              aria-label={t("deleteEntryAria")}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {entry.baseDescription ? (
          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
            {entry.baseDescription}
          </p>
        ) : null}

        <EntryBadgeRow entry={entry} memoryCount={memoryCount} />
      </CardContent>
    </Card>
  );
}

function useLedgerWorkspaceState(initialLedger: CareerLedger) {
  const t = useTranslations("ledger");
  const [ledger, setLedger] = useState<CareerLedger>(initialLedger);
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    session: number;
    editing: CareerEntry | null;
  }>({ open: false, session: 0, editing: null });
  const [syncPending, startSyncTransition] = useTransition();

  const handleSync = (): void => {
    startSyncTransition(async () => {
      const res = await syncLedgerFromResumesAction();
      if (!res.ok) return;
      setLedger(res.ledger);
      toastManager.add({
        type: "success",
        title: res.inserted > 0 ? t("syncedToast", { count: res.inserted }) : t("alreadySyncedToast"),
      });
    });
  };

  const handleEntrySaved = (saved: CareerEntry): void => {
    setLedger((prev) => {
      const exists = prev.entries.some((e) => e.id === saved.id);
      const nextEntries = exists
        ? prev.entries.map((e) => (e.id === saved.id ? saved : e))
        : [saved, ...prev.entries];
      return { ...prev, entries: nextEntries };
    });
  };

  const handleDeleteEntry = (entryId: string): void => {
    void deleteCareerEntryAction(entryId).then((res) => {
      if (!res.ok) return;
      setLedger((prev) => ({
        ...prev,
        entries: prev.entries.filter((entry) => entry.id !== entryId),
      }));
    });
  };

  return { ledger, setLedger, dialogState, setDialogState, syncPending, handleSync, handleEntrySaved, handleDeleteEntry };
}

export function LedgerWorkspace({
  initialLedger,
}: {
  initialLedger: CareerLedger;
}): React.JSX.Element {
  const t = useTranslations("ledger");
  const state = useLedgerWorkspaceState(initialLedger);

  const memoryCounts = new Map<string, number>();
  for (const mem of state.ledger.memories) {
    if (mem.entryId) memoryCounts.set(mem.entryId, (memoryCounts.get(mem.entryId) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={state.syncPending} onClick={state.handleSync}>
            <RefreshCw className={`size-3.5 ${state.syncPending ? "animate-spin" : ""}`} />
            <span>{state.syncPending ? t("syncing") : t("syncFromResumes")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => { state.setDialogState((prev) => ({ open: true, session: prev.session + 1, editing: null })); }}
          >
            <Plus className="size-4" />
            <span>{t("addEntry")}</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.9fr)]">
        <div className="space-y-3">
          {state.ledger.entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
              <BookMarked className="mb-3 size-6 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">{t("emptyTitle")}</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">{t("emptyDesc")}</p>
            </div>
          ) : (
            state.ledger.entries.map((entry) => (
              <EntryItemCard
                key={entry.id}
                entry={entry}
                memoryCount={memoryCounts.get(entry.id) ?? 0}
                onEdit={(target) => {
                  state.setDialogState((prev) => ({ open: true, session: prev.session + 1, editing: target }));
                }}
                onDelete={state.handleDeleteEntry}
              />
            ))
          )}
        </div>

        <div className="space-y-5">
          <CompileRoleCard hasData={state.ledger.entries.length > 0 || state.ledger.memories.length > 0} />
          <MemoryLogPanel
            entries={state.ledger.entries}
            memories={state.ledger.memories}
            onMemoryAdded={(memory: CareerMemory) => {
              state.setLedger((prev) => ({ ...prev, memories: [memory, ...prev.memories] }));
            }}
            onMemoryDeleted={(memoryId: string) => {
              state.setLedger((prev) => ({
                ...prev,
                memories: prev.memories.filter((m) => m.id !== memoryId),
              }));
            }}
          />
        </div>
      </div>

      <CareerEntryDialog
        key={state.dialogState.session}
        open={state.dialogState.open}
        onOpenChange={(open) => { state.setDialogState((prev) => ({ ...prev, open })); }}
        initialEntry={state.dialogState.editing}
        onSaved={state.handleEntrySaved}
      />
    </div>
  );
}
