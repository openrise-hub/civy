"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const autoRanRef = useRef(false);

  const rawSnapshot = useSyncExternalStore(subscribeStorage, getClientRawDraft, () => null);
  const draft = useMemo(
    () => (rawSnapshot && !dismissed ? loadSandboxResume() : null),
    [rawSnapshot, dismissed],
  );

  useEffect(() => {
    if (!autoImport || !draft || autoRanRef.current) return;
    autoRanRef.current = true;
    startTransition(async () => {
      const res = await importResumeAction({
        title: draft.title || "Imported Draft",
        data: {
          metadata: draft.metadata,
          personal: draft.personal,
          sections: draft.sections,
        },
      });
      if (res.ok) {
        clearSandboxResume();
        toastManager.add({ type: "success", title: "Browser draft saved to your account" });
        router.push(`/editor/${res.id}`);
      }
    });
  }, [autoImport, draft, router]);

  if (!draft) return null;

  const handleImport = (): void => {
    startTransition(async () => {
      const res = await importResumeAction({
        title: draft.title || "Imported Draft",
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
      toastManager.add({ type: "success", title: "Draft imported to your workspace" });
      router.push(`/editor/${res.id}`);
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-0.5 text-sm">
        <p className="font-semibold text-foreground">
          You have an unsaved browser draft ({draft.personal.fullName || draft.title})
        </p>
        <p className="text-xs text-muted-foreground">
          Import it into your Civy account to keep editing and publish a live link.
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button size="sm" onClick={handleImport} disabled={isPending}>
          <CloudUploadIcon className="size-4" />
          <span>{isPending ? "Importing..." : "Import draft"}</span>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => { clearSandboxResume(); setDismissed(true); }}
          aria-label="Dismiss draft"
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
