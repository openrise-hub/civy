"use client";

import type * as React from "react";
import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, EyeIcon, Globe, Upload } from "lucide-react";
import { useDashboardShell } from "@/components/app/DashboardShellContext";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { computeResumeReadiness } from "@/lib/resumes/readiness";
import type { ResumeListItem } from "@/lib/resumes/queries";

interface WorkspaceSummaryStripProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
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
  return (
    <div className="flex md:hidden items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground shrink-0">
          <CheckCircle2 className="size-3.5 text-primary" />
          <span className="tabular-nums">{completed}/{total}</span>
          <span className="text-muted-foreground font-normal">ready</span>
        </span>
        <span className="h-3.5 w-px bg-border shrink-0" />
        <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums truncate">
          <EyeIcon className="size-3.5 shrink-0" />
          <span>{totalViews.toLocaleString()} views</span>
        </span>
      </div>
      <Link href={`/editor/${latestId}`} className="inline-flex items-center gap-1 font-medium text-primary shrink-0">
        Continue
        <ArrowUpRight className="size-3.5" />
      </Link>
    </div>
  );
}

export function WorkspaceSummaryStrip({
  resumes,
  viewCounts,
}: WorkspaceSummaryStripProps): React.JSX.Element | null {
  const shell = useDashboardShell();

  const metrics = useMemo(() => {
    const latest = resumes[0];
    if (!latest) return null;
    const hydrated = hydrateResumeFromRecord({
      id: latest.id,
      title: latest.title,
      isPublic: latest.is_public,
      data: latest.data ?? {},
    });
    const readiness = computeResumeReadiness(hydrated);
    const liveCount = resumes.filter((r) => r.is_public).length;
    const totalViews = Object.values(viewCounts).reduce((sum, count) => sum + count, 0);
    return { latest, readiness, liveCount, totalViews };
  }, [resumes, viewCounts]);

  if (!metrics) return null;

  return (
    <>
      <MobileSummaryBar
        latestId={metrics.latest.id}
        completed={metrics.readiness.completed}
        total={metrics.readiness.total}
        totalViews={metrics.totalViews}
      />
      <div className="hidden md:grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0 space-y-1">
            <div className="text-[11px] font-medium text-muted-foreground">Latest draft readiness</div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tabular-nums text-foreground">
                {metrics.readiness.completed}/{metrics.readiness.total}
              </span>
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${String(metrics.readiness.percent)}%` }} />
              </span>
            </div>
          </div>
          <Link href={`/editor/${metrics.latest.id}`} className="civy-press inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/50 hover:text-primary shrink-0">
            Continue
            <ArrowUpRight className="size-3.5 text-primary" />
          </Link>
        </div>
        <Link href="/dashboard/analytics" className="group flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40">
          <div className="min-w-0 space-y-1">
            <div className="text-[11px] font-medium text-muted-foreground">Published &amp; views</div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-lg font-bold tabular-nums text-foreground">{metrics.totalViews.toLocaleString()}</span>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Globe className="size-3 text-primary" />
                {metrics.liveCount} live
              </span>
            </div>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary shrink-0" />
        </Link>
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="min-w-0 space-y-0.5">
            <div className="text-[11px] font-medium text-muted-foreground">Bring an existing CV</div>
            <div className="text-xs font-medium text-foreground truncate">PDF, YAML, JSON, or CSV</div>
          </div>
          <button
            type="button"
            onClick={() => { shell?.setImportOpen(true); }}
            className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/50 hover:text-primary shrink-0"
          >
            <Upload className="size-3.5 text-primary" />
            Import
          </button>
        </div>
      </div>
    </>
  );
}
