"use client";

import type * as React from "react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { FileText, RotateCcw, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { formatRelativeTime } from "@/lib/resume-helpers";
import { restoreResume, type DeletedResumeItem } from "@/lib/resumes/management-actions";

interface TrashCardProps {
  resume: DeletedResumeItem;
}

export function TrashCard({ resume }: TrashCardProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [nowMs] = useState(() => Date.now());

  const timeUnits = useMemo(
    () => ({
      justNow: tCommon("justNow"),
      mAgo: tCommon("mAgo"),
      hAgo: tCommon("hAgo"),
      dAgo: tCommon("dAgo"),
    }),
    [tCommon],
  );

  const remainingLabel = useMemo(() => {
    const deletedDate = new Date(resume.deleted_at);
    const purgeDate = new Date(deletedDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    const remainingMs = purgeDate.getTime() - nowMs;
    const remainingHours = Math.max(0, Math.floor(remainingMs / (1000 * 60 * 60)));
    const remainingDays = Math.floor(remainingHours / 24);

    if (remainingDays > 0) {
      return t("trashUnits.daysHours", { days: remainingDays, hours: remainingHours % 24 });
    }
    if (remainingHours > 0) {
      return t("trashUnits.hoursOnly", { hours: remainingHours });
    }
    return t("trashUnits.lessThanHour");
  }, [nowMs, resume.deleted_at, t]);

  const handleRestore = (): void => {
    startTransition(async () => {
      const result = await restoreResume(resume.id);
      if (result.error) {
        toastManager.add({
          type: "error",
          title: t("restoreError"),
          description: result.error,
        });
      } else {
        toastManager.add({
          type: "success",
          title: t("restoreSuccess"),
        });
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/20">
      <div className="flex items-start gap-3 min-w-0">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
          <FileText className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-sm font-semibold text-foreground">
            {resume.title || t("untitled")}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {t("deletedAgo", { time: formatRelativeTime(resume.deleted_at, timeUnits, locale) })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
          <Clock className="size-3.5" />
          {t("autoDeleteWarning", { time: remainingLabel })}
        </span>
        <Button size="xs" variant="outline" onClick={handleRestore} disabled={isPending}>
          <RotateCcw className="size-3.5" />
          {t("restore")}
        </Button>
      </div>
    </div>
  );
}
