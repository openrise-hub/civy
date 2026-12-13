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
    <div className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-xl border border-[#24333a] bg-[#0b1215] p-5 text-[#f7f6f2] dark:bg-[#111b20]">
      <div className="absolute inset-y-0 left-0 w-1 bg-[#059669]" />

      <div className="flex items-center justify-between gap-2 pl-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-tight text-[#10b981]">{t("tipTitle")}</span>
          <span className="rounded-md border border-white/12 bg-white/6 px-2 py-0.5 text-[10px] font-medium text-[#cbd5e1]">
            {category}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span className="pr-1 font-mono text-[11px] tabular-nums text-[#94a3b8]">
            {safeIndex + 1}/{tips.length}
          </span>
          <button
            type="button"
            onClick={() => { setIndex((prev) => prev - 1); }}
            aria-label="Previous tip"
            className="civy-press flex size-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#e2e8f0] hover:bg-white/12"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { setIndex((prev) => prev + 1); }}
            aria-label="Next tip"
            className="civy-press flex size-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#e2e8f0] hover:bg-white/12"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>

      <p className="pl-2 font-display text-[15px] font-medium leading-relaxed text-[#f7f6f2]">
        {tip}
      </p>
    </div>
  );
}
