"use client";

import type * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { bulkDeleteResumes, bulkDuplicateResumes } from "@/lib/resumes/management-actions";
import { useTranslations } from "next-intl";

interface SelectionActionBarProps {
  selectedResumes: Set<string>;
  setSelectedResumes: (selected: Set<string>) => void;
  setIsSelectionMode: (isSelectionMode: boolean) => void;
}

export function SelectionActionBar({
  selectedResumes,
  setSelectedResumes,
  setIsSelectionMode,
}: SelectionActionBarProps): React.JSX.Element | null {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");

  if (selectedResumes.size === 0) return null;

  const handleClearSelection = (): void => {
    setSelectedResumes(new Set());
    setIsSelectionMode(false);
  };

  const runBulkAction = (
    action: (ids: string[]) => Promise<{ error?: string; count?: number }>,
    successKey: "bulkDuplicateSuccess" | "bulkDeleteSuccess",
    errorTitle: string,
  ): void => {
    startTransition(async () => {
      try {
        const ids = Array.from(selectedResumes);
        const result = await action(ids);
        if (result.error) {
          toastManager.add({ type: "error", title: result.error });
          return;
        }
        toastManager.add({
          type: "success",
          title: t(successKey, { count: result.count ?? ids.length }),
        });
        handleClearSelection();
        router.refresh();
      } catch {
        toastManager.add({ type: "error", title: errorTitle });
      }
    });
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 px-4 py-3 bg-card border shadow-xl rounded-full animate-in slide-in-from-bottom-5 motion-reduce:animate-none">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium whitespace-nowrap px-2">
          {t("itemsSelected", { count: selectedResumes.size })}
        </span>
        <Button variant="ghost" size="icon-sm" aria-label={t("clearSelectionAria")} onClick={handleClearSelection} className="rounded-full h-6 w-6">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="h-4 w-px bg-border" />
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => { runBulkAction(bulkDuplicateResumes, "bulkDuplicateSuccess", tCommon("errorDuplicating")); }}
          disabled={isPending}
        >
          <Copy className="h-4 w-4 me-2" />
          {t("bulkDuplicate")}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => { runBulkAction(bulkDeleteResumes, "bulkDeleteSuccess", tCommon("errorDeleting")); }}
          disabled={isPending}
        >
          <Trash2 className="h-4 w-4 me-2" />
          {t("bulkDelete")}
        </Button>
      </div>
    </div>
  );
}
