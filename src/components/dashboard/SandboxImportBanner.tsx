"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CloudUploadIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import {
  clearSandboxResume,
  loadSandboxResume,
  SANDBOX_STORAGE_KEY,
} from "@/lib/sandbox";
import { importResumeAction } from "@/lib/resumes/workspace-actions";

function subscribeStorage(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener("storage", callback); };
}

function getClientRawDraft(): string | null {
  try {
    return window.localStorage.getItem(SANDBOX_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function SandboxImportBanner({
  autoImport = false,
}: {
  autoImport?: boolean;
}): React.JSX.Element | null {
  const t = useTranslations("dashboard.sandboxImport");
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const autoRanRef = useRef(false);

  const rawSnapshot = useSyncExternalStore(subscribeStorage, getClientRawDraft, () => null);
  const draft = useMemo(
    () => (rawSnapshot && !dismissed ? loadSandboxResume() : null),
    [rawSnapshot, dismissed],
  );
  const defaultTitle = t("defaultTitle");
  const savedToast = t("savedToast");

  useEffect(() => {
    if (!autoImport || !draft || autoRanRef.current) return;
    autoRanRef.current = true;
    startTransition(async () => {
      const res = await importResumeAction({
        title: draft.title || defaultTitle,
        data: {
          metadata: draft.metadata,
          personal: draft.personal,
          sections: draft.sections,
        },
      });
      if (res.ok) {
        clearSandboxResume();
        toastManager.add({ type: "success", title: savedToast });
        router.push(`/editor/${res.id}`);
      }
    });
  }, [autoImport, draft, router, defaultTitle, savedToast]);

  if (!draft) return null;

  const handleImport = (): void => {
    startTransition(async () => {
      const res = await importResumeAction({
        title: draft.title || defaultTitle,
        data: {
          metadata: draft.metadata,
          personal: draft.personal,
          sections: draft.sections,
        },
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error });
        return;
      }
      clearSandboxResume();
      setDismissed(true);
      toastManager.add({ type: "success", title: t("importedToast") });
      router.push(`/editor/${res.id}`);
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-0.5 text-sm">
        <p className="font-semibold text-foreground">
          {t("bannerTitle", { name: draft.personal.fullName || draft.title })}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("bannerDesc")}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button size="sm" onClick={handleImport} disabled={isPending}>
          <CloudUploadIcon className="size-4" />
          <span>{isPending ? t("importing") : t("importAction")}</span>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => { clearSandboxResume(); setDismissed(true); }}
          aria-label={t("dismissAria")}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
