"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { History, RotateCcw, Lock, X } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { useUser } from "@/contexts/UserContext";
import { formatRelativeTime } from "@/lib/resume-helpers";
import {
  getResumeHistory,
  restoreVersion,
  type HistoryEntry,
} from "@/lib/resumes/management-actions";

interface VersionHistoryProps {
  resumeId: string;
  trigger: React.ReactElement;
}

type HistoryLoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "loaded"; entries: HistoryEntry[] };

function HistoryEntriesList({
  entries,
  confirmId,
  isPending,
  onRequestConfirm,
  onCancelConfirm,
  onRestore,
}: {
  entries: HistoryEntry[];
  confirmId: string | null;
  isPending: boolean;
  onRequestConfirm: (id: string) => void;
  onCancelConfirm: () => void;
  onRestore: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("versionHistory");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const timeUnits = {
    justNow: tCommon("justNow"),
    mAgo: tCommon("mAgo"),
    hAgo: tCommon("hAgo"),
    dAgo: tCommon("dAgo"),
  };

  if (entries.length === 0) {
    return <div className="py-8 text-center text-sm text-muted-foreground">{t("empty")}</div>;
  }

  return (
    <div className="max-h-80 space-y-2 overflow-y-auto">
      {entries.map((entry) => (
        <div key={entry.id} className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <div className="text-sm font-medium">{t("versionLabel", { version: entry.version })}</div>
            <div className="text-xs text-muted-foreground">{formatRelativeTime(entry.created_at, timeUnits, locale)}</div>
          </div>
          {confirmId === entry.id ? (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  onRestore(entry.id);
                }}
                disabled={isPending}
              >
                {isPending ? "..." : t("confirm")}
              </Button>
              <Button size="sm" variant="ghost" onClick={onCancelConfirm} disabled={isPending}>
                <X className="size-3" />
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onRequestConfirm(entry.id);
              }}
            >
              <RotateCcw className="size-3" />
              {t("restore")}
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function HistoryPanelBody({
  isPremium,
  loadState,
  confirmId,
  isPending,
  onRequestConfirm,
  onCancelConfirm,
  onRestore,
}: {
  isPremium: boolean;
  loadState: HistoryLoadState;
  confirmId: string | null;
  isPending: boolean;
  onRequestConfirm: (id: string) => void;
  onCancelConfirm: () => void;
  onRestore: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("versionHistory");

  if (!isPremium) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-border bg-muted text-primary">
          <Lock className="size-5" />
        </div>
        <p className="text-sm font-medium">{t("proOnly")}</p>
        <p className="text-xs text-muted-foreground">{t("proOnlyDescription")}</p>
        <div className="mt-2">
          <UpgradeModal trigger={<Button size="sm">{t("proCta")}</Button>} />
        </div>
      </div>
    );
  }

  if (loadState.status !== "loaded") {
    return <div className="py-8 text-center text-sm text-muted-foreground">{t("loading")}</div>;
  }

  return (
    <HistoryEntriesList
      entries={loadState.entries}
      confirmId={confirmId}
      isPending={isPending}
      onRequestConfirm={onRequestConfirm}
      onCancelConfirm={onCancelConfirm}
      onRestore={onRestore}
    />
  );
}

export function VersionHistory({ resumeId, trigger }: VersionHistoryProps): React.JSX.Element {
  const t = useTranslations("versionHistory");
  const { isPremium } = useUser();
  const router = useRouter();
  const [loadState, setLoadState] = useState<HistoryLoadState>({ status: "idle" });
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const fetchHistory = async (): Promise<void> => {
    if (!isPremium) return;
    setLoadState({ status: "loading" });
    const data = await getResumeHistory(resumeId);
    setLoadState({ status: "loaded", entries: data });
  };

  const handleOpenChange = (isOpen: boolean): void => {
    setOpen(isOpen);
    if (isOpen) void fetchHistory();
  };

  const handleRestore = (historyId: string): void => {
    startTransition(async () => {
      const result = await restoreVersion(resumeId, historyId);
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
      } else {
        toastManager.add({ type: "success", title: t("restoreSuccess") });
        setOpen(false);
        router.refresh();
      }
      setConfirmId(null);
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-5" />
            {t("title")}
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <HistoryPanelBody
            isPremium={isPremium}
            loadState={loadState}
            confirmId={confirmId}
            isPending={isPending}
            onRequestConfirm={setConfirmId}
            onCancelConfirm={() => {
              setConfirmId(null);
            }}
            onRestore={handleRestore}
          />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
