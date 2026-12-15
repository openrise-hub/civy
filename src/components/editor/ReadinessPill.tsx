"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Circle, PlusIcon } from "lucide-react";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { useResumeStore } from "@/stores/useResumeStore";
import { computeResumeReadiness, type ReadinessCheck } from "@/lib/resumes/readiness";

function ReadinessRing({ percent }: { percent: number }): React.JSX.Element {
  const radius = 6.5;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  return (
    <svg className="size-4 -rotate-90 shrink-0" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r={radius} fill="none" stroke="currentColor" strokeWidth="2.2" className="text-border" />
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        className="text-primary transition-[stroke-dashoffset] duration-300"
      />
    </svg>
  );
}

export function ReadinessPill({
  compact = false,
  onSelectTarget,
}: {
  compact?: boolean;
  onSelectTarget?: (() => void) | undefined;
}): React.JSX.Element {
  const t = useTranslations("editor.readiness");
  const [open, setOpen] = useState(false);
  const resume = useResumeStore((s) => s.resume);
  const requestFocus = useResumeStore((s) => s.requestFocus);
  const addSection = useResumeStore((s) => s.addSection);

  const readiness = useMemo(() => computeResumeReadiness(resume), [resume]);

  const handleCheckAction = (check: ReadinessCheck): void => {
    setOpen(false);
    if (check.actionTarget.startsWith("add:") && check.presetType) {
      addSection(check.presetType, t(`checks.${check.key}`));
    } else {
      requestFocus(check.actionTarget);
    }
    onSelectTarget?.();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/80 px-2 py-1 text-xs font-medium text-foreground hover:border-primary/50 hover:bg-muted/60"
            title={t("title")}
          >
            <ReadinessRing percent={readiness.percent} />
            <span className="tabular-nums">{readiness.completed}/{readiness.total}</span>
            {!compact ? (
              <span className="hidden xl:inline text-muted-foreground tabular-nums">
                {t("wordShort", { count: readiness.wordCount })}
              </span>
            ) : null}
          </button>
        }
      />
      <PopoverPopup align="start" side="bottom" sideOffset={6} className="w-64 p-3">
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2">
            <div>
              <p className="font-display text-xs font-semibold text-foreground">{t("heading")}</p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t("summary", {
                  completed: readiness.completed,
                  total: readiness.total,
                  words: readiness.wordCount,
                })}
              </p>
            </div>
            <span className="font-display text-sm font-bold tabular-nums text-primary">
              {readiness.percent}%
            </span>
          </div>

          <div className="space-y-1">
            {readiness.checks.map((check) => (
              <button
                key={check.key}
                type="button"
                onClick={() => { handleCheckAction(check); }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2 min-w-0">
                  {check.done ? (
                    <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                  ) : (
                    <Circle className="size-3.5 shrink-0 text-muted-foreground/50" />
                  )}
                  <span className={check.done ? "text-muted-foreground line-through" : "font-medium text-foreground"}>
                    {t(`checks.${check.key}`)}
                  </span>
                </span>
                {!check.done ? (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary shrink-0">
                    <PlusIcon className="size-3" />
                    {t("add")}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
}
