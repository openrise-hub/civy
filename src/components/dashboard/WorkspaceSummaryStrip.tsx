"use client";

import type * as React from "react";
import { useMemo } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, CheckCircle2, EyeIcon, FolderIcon, Globe } from "lucide-react";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { computeResumeReadiness } from "@/lib/resumes/readiness";
import { formatRelativeTime } from "@/lib/resume-helpers";
import { getTemplateEntry } from "@/lib/templates/registry";
import type { ResumeListItem } from "@/lib/resumes/queries";

interface WorkspaceSummaryStripProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folderCount?: number;
}

function MobileSummaryBar({
  latestId,
  completed,
  total,
  totalViews,
}: {
  latestId: string;
  completed: number;
  total: number;
  totalViews: number;
}): React.JSX.Element {
  const t = useTranslations("dashboard.summaryStrip");

  return (
    <div className="flex md:hidden items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground shrink-0">
          <CheckCircle2 className="size-3.5 text-primary" />
          <span className="tabular-nums">{completed}/{total}</span>
          <span className="text-muted-foreground font-normal">{t("readyShort")}</span>
        </span>
        <span className="h-3.5 w-px bg-border shrink-0" />
        <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums truncate">
          <EyeIcon className="size-3.5 shrink-0" />
          <span>{t("viewsCount", { count: totalViews.toLocaleString() })}</span>
        </span>
      </div>
      <Link href={`/editor/${latestId}`} className="font-medium text-primary shrink-0">
        {t("continue")}
      </Link>
    </div>
  );
}

interface SummaryMetrics {
  latestId: string;
  completed: number;
  total: number;
  percent: number;
  templateName: string;
  editedTime: string;
  liveCount: number;
  totalViews: number;
  resumeCount: number;
  folderCount: number;
}

function DesktopSummaryBar({ metrics }: { metrics: SummaryMetrics }): React.JSX.Element {
  const t = useTranslations("dashboard.summaryStrip");

  return (
    <div className="hidden md:grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 space-y-1">
          <div className="text-[11px] font-medium text-muted-foreground">{t("latestReadiness")}</div>
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold tabular-nums text-foreground">
              {metrics.completed}/{metrics.total}
            </span>
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full w-full origin-left rounded-full bg-primary transition-transform duration-300 motion-reduce:transition-none"
                style={{ transform: `scaleX(${String(Math.max(0, Math.min(1, metrics.percent / 100)))})` }}
              />
            </span>
          </div>
        </div>
        <Link href={`/editor/${metrics.latestId}`} className="civy-press inline-flex items-center rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/50 hover:text-primary shrink-0">
          {t("continue")}
        </Link>
      </div>
      <Link href="/dashboard/analytics" className="group flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40">
        <div className="min-w-0 space-y-1">
          <div className="text-[11px] font-medium text-muted-foreground">{t("publishedAndViews")}</div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg font-bold tabular-nums text-foreground">{metrics.totalViews.toLocaleString()}</span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Globe className="size-3 text-primary" />
              {t("liveCount", { count: metrics.liveCount })}
            </span>
          </div>
        </div>
        <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0 shrink-0 rtl:-scale-x-100" />
      </Link>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 space-y-1">
          <div className="text-[11px] font-medium text-muted-foreground">{t("workspaceLibrary")}</div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-display text-lg font-bold tabular-nums text-foreground">{metrics.resumeCount}</span>
            <span>{t("resumesLabel", { count: metrics.resumeCount })}</span>
            <span className="inline-flex items-center gap-1">
              <FolderIcon className="size-3 text-primary" />
              <span className="tabular-nums">{metrics.folderCount}</span>
              <span>{t("foldersLabel", { count: metrics.folderCount })}</span>
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0 text-end">
          <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground">
            {metrics.templateName}
          </span>
          <span className="text-[11px] text-muted-foreground tabular-nums">{metrics.editedTime}</span>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceSummaryStrip({
  resumes,
  viewCounts,
  folderCount = 0,
}: WorkspaceSummaryStripProps): React.JSX.Element | null {
  const tCommon = useTranslations("common");
  const tTplNames = useTranslations("templates.names");
  const locale = useLocale();
  const timeUnits = useMemo(
    () => ({
      justNow: tCommon("justNow"),
      mAgo: tCommon("mAgo"),
      hAgo: tCommon("hAgo"),
      dAgo: tCommon("dAgo"),
    }),
    [tCommon],
  );

  const metrics = useMemo<SummaryMetrics | null>(() => {
    const latest = resumes[0];
    if (!latest) return null;
    const hydrated = hydrateResumeFromRecord({
      id: latest.id,
      title: latest.title,
      isPublic: latest.is_public,
      data: latest.data ?? {},
    });
    const readiness = computeResumeReadiness(hydrated);
    const templateKey = hydrated.metadata.template || "modern";
    const entry = getTemplateEntry(templateKey);
    const templateName = entry ? tTplNames(entry.id) : templateKey;
    const liveCount = resumes.filter((r) => r.is_public).length;
    const totalViews = Object.values(viewCounts).reduce((sum, count) => sum + count, 0);
    return {
      latestId: latest.id,
      completed: readiness.completed,
      total: readiness.total,
      percent: readiness.percent,
      templateName,
      editedTime: formatRelativeTime(latest.updated_at, timeUnits, locale),
      liveCount,
      totalViews,
      resumeCount: resumes.length,
      folderCount,
    };
  }, [resumes, viewCounts, folderCount, timeUnits, locale, tTplNames]);

  if (!metrics) return null;

  return (
    <>
      <MobileSummaryBar
        latestId={metrics.latestId}
        completed={metrics.completed}
        total={metrics.total}
        totalViews={metrics.totalViews}
      />
      <DesktopSummaryBar metrics={metrics} />
    </>
  );
}
