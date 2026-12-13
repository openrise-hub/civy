"use client";

import type * as React from "react";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { templateRegistry } from "@/lib/templates/registry";
import { createJohnDoeResume } from "@/lib/sample-data";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { Button } from "@/components/ui/button";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
import { useUser } from "@/contexts/UserContext";
import { PRO_TEMPLATES } from "@/constants/limits";
import { tryTemplate } from "@/lib/resumes/actions";

export function TemplateOfTheWeek(): React.JSX.Element | null {
  const t = useTranslations("dashboard");
  const tInd = useTranslations("industries");
  const { isPremium } = useUser();

  const template = useMemo(() => {
    let entries = Object.entries(templateRegistry);
    if (!isPremium) {
      entries = entries.filter(([key]) => !(PRO_TEMPLATES as readonly string[]).includes(key));
    }
    if (entries.length === 0) return null;
    const selected = entries[new Date().getDate() % entries.length];
    if (!selected) return null;
    return { key: selected[0], entry: selected[1] };
  }, [isPremium]);

  const sampleResume = useMemo(() => {
    if (!template) return null;
    const raw = createJohnDoeResume(template.key);
    return hydrateResumeFromRecord({
      id: `totw-${template.key}`,
      title: template.entry.name,
      isPublic: false,
      data: { ...raw },
    });
  }, [template]);

  if (!template || !sampleResume) return null;

  return (
    <div className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-[border-color,box-shadow] duration-200 hover:border-foreground/20 hover:shadow-sm">
      <div className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-[var(--civy-desk)]">
        <ResumeThumbnail resume={sampleResume} className="h-full w-full" insetPadding={5} hoverLift />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-[11px] font-medium text-primary">{t("templateOfTheWeek")}</div>
        <div className="font-display text-base font-semibold tracking-tight text-foreground truncate">
          {template.entry.name}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{template.entry.description}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="hidden sm:flex flex-wrap gap-1">
            {template.entry.industries.slice(0, 2).map((ind) => (
              <span key={ind} className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {tInd(ind)}
              </span>
            ))}
          </div>
          <form action={tryTemplate}>
            <input type="hidden" name="template" value={template.key} />
            <Button type="submit" size="xs" variant="outline" className="civy-press">
              {t("tryTemplate")}
              <ArrowUpRight className="size-3.5 text-primary" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
