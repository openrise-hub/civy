"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";

function inferTipCategory(tip: string): string {
  const lower = tip.toLowerCase();
  if (/ats|keyword|job description|tailor/.test(lower)) return "ATS";
  if (/metric|number|%|quantif|result|impact|action verb/.test(lower)) return "Impact";
  if (/page|font|margin|format|space|pdf|length/.test(lower)) return "Layout";
  return "Writing";
}

export function TipCard(): React.JSX.Element | null {
  const t = useTranslations("dashboard");
  const rawTips: unknown = t.raw("tips");
  const tips = Array.isArray(rawTips)
    ? rawTips.filter((entry): entry is string => typeof entry === "string")
    : [];

  const [index, setIndex] = useState(() => (tips.length > 0 ? new Date().getDate() % tips.length : 0));

  if (tips.length === 0) return null;
  const safeIndex = ((index % tips.length) + tips.length) % tips.length;
  const tip = tips[safeIndex] ?? "";
  const category = inferTipCategory(tip);

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-tight text-primary">{t("tipTitle")}</span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {category}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span className="pr-1 font-mono text-[11px] tabular-nums text-muted-foreground">
            {safeIndex + 1}/{tips.length}
          </span>
          <button
            type="button"
            onClick={() => { setIndex((prev) => prev - 1); }}
            aria-label="Previous tip"
            className="civy-press flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => { setIndex((prev) => prev + 1); }}
            aria-label="Next tip"
            className="civy-press flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="font-display text-[15px] font-medium leading-relaxed text-foreground">
        {tip}
      </p>
    </div>
  );
}
