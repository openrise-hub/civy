"use client";

import type * as React from "react";
import { LightbulbIcon } from "lucide-react";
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
    <div className="rounded-xl border bg-muted/30 p-4 text-sm">
      <div className="flex items-center gap-2 mb-2">
        <LightbulbIcon className="size-4 text-yellow-500" />
        <span className="font-medium text-xs uppercase tracking-wider text-muted-foreground">
          {t("tipTitle")}
        </span>
      </div>
      <p className="text-muted-foreground leading-relaxed">{tip}</p>
    </div>
  );
}
