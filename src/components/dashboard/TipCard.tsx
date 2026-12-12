"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";

export function TipCard(): React.JSX.Element | null {
  const t = useTranslations("dashboard");
  const rawTips: unknown = t.raw("tips");
  const tips = Array.isArray(rawTips)
    ? rawTips.filter((entry): entry is string => typeof entry === "string")
    : [];
  if (tips.length === 0) return null;
  const tip = tips[new Date().getDate() % tips.length];

  return (
    <div className="flex flex-col justify-center rounded-xl border border-border bg-card p-5 text-sm">
      <div className="mb-1.5 text-xs font-medium text-primary">{t("tipTitle")}</div>
      <p className="text-muted-foreground leading-relaxed">{tip}</p>
    </div>
  );
}
