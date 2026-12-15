"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, PenLineIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import {
  applyBulletDiffLine,
  computeBulletDiffs,
  type BulletDiffSuggestion,
} from "@/lib/resumes/ats-diff";

function DiffCard({
  diff,
  onAccept,
  onDismiss,
}: {
  diff: BulletDiffSuggestion;
  onAccept: (diff: BulletDiffSuggestion) => void;
  onDismiss: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {diff.sectionTitle}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => { onDismiss(diff.id); }}
            aria-label={t("dismissSuggestionAria")}
          >
            <XIcon className="size-3" />
          </Button>
          <Button
            type="button"
            size="xs"
            variant="default"
            onClick={() => { onAccept(diff); }}
          >
            <CheckIcon className="size-3" />
            <span>{t("apply")}</span>
          </Button>
        </div>
      </div>
      <p className="rounded-md bg-destructive/10 px-2.5 py-1.5 text-xs text-muted-foreground line-through leading-relaxed">
        {diff.original}
      </p>
      <p className="rounded-md bg-primary/10 px-2.5 py-1.5 text-xs text-foreground leading-relaxed">
        {diff.suggested.replace(/^[-•*]\s+/, "")}
      </p>
    </div>
  );
}

export function AtsBulletDiffList({
  rewrittenResume,
}: {
  rewrittenResume: string;
}): React.JSX.Element | null {
  const t = useTranslations("editor.preview");
  const resume = useResumeStore((s) => s.resume);
  const updateItem = useResumeStore((s) => s.updateItem);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(() => new Set());

  const suggestions = useMemo(
    () => computeBulletDiffs(resume, rewrittenResume).filter((d) => !resolvedIds.has(d.id)),
    [resume, rewrittenResume, resolvedIds],
  );

  if (suggestions.length === 0) return null;

  const handleAccept = (diff: BulletDiffSuggestion): void => {
    const section = resume.sections.find((s) => s.id === diff.sectionId);
    const item = section?.content.items.find((i) => i.id === diff.itemId);
    if (item?.type !== "description") return;
    const nextValue = applyBulletDiffLine(item.value, diff.lineIndex, diff.suggested);
    updateItem(diff.sectionId, diff.itemId, { value: nextValue });
    setResolvedIds((prev) => new Set(prev).add(diff.id));
    toastManager.add({ type: "success", title: t("bulletUpdated") });
  };

  const handleDismiss = (id: string): void => {
    setResolvedIds((prev) => new Set(prev).add(id));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5">
        <PenLineIcon className="size-3.5 text-primary" />
        <p className="text-xs font-semibold text-foreground">
          {t("suggestedBullets", { count: suggestions.length })}
        </p>
      </div>
      <div className="space-y-2">
        {suggestions.map((diff) => (
          <DiffCard key={diff.id} diff={diff} onAccept={handleAccept} onDismiss={handleDismiss} />
        ))}
      </div>
    </div>
  );
}

export function AtsRewriteBlock({
  originalText,
  rewrittenResume,
}: {
  originalText: string;
  rewrittenResume: string;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const handleCopyRewrite = (): void => {
    void navigator.clipboard.writeText(rewrittenResume).then(() => {
      setCopiedRewrite(true);
      toastManager.add({ type: "success", title: t("rewriteCopied") });
      setTimeout(() => { setCopiedRewrite(false); }, 2000);
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">{t("atsRewritten")}</p>
        <Button size="xs" variant="ghost" onClick={handleCopyRewrite}>
          {copiedRewrite ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          <span>{copiedRewrite ? t("copied") : t("copyRewrite")}</span>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("atsPreviewNote")}</p>
      <div className="grid grid-cols-1 gap-3">
        <div className="rounded-lg border border-border bg-muted/30 p-3 max-h-52 overflow-y-auto">
          <p className="text-[11px] font-medium text-muted-foreground mb-1">{t("atsOriginal")}</p>
          <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground leading-relaxed">{originalText}</pre>
        </div>
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 max-h-60 overflow-y-auto">
          <p className="text-[11px] font-medium text-primary mb-1">{t("atsRewritten")}</p>
          <pre className="text-xs whitespace-pre-wrap font-mono text-foreground leading-relaxed">{rewrittenResume}</pre>
        </div>
      </div>
    </div>
  );
}
