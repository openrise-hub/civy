import type * as React from "react";
import { getTranslations } from "next-intl/server";
import { EyeIcon, DownloadIcon, Lock, BarChart3 } from "lucide-react";
import Link from "next/link";
import { getProfile } from "@/lib/profile/actions";
import { isCommunityEdition } from "@/lib/edition";
import { getResumes } from "@/lib/resumes/actions";
import { getAnalyticsSummary } from "@/lib/analytics/actions";
import { AnalyticsActivityChart, AnalyticsDimensionGrid } from "@/components/analytics/AnalyticsCharts";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";

async function AnalyticsLockedView(): Promise<React.JSX.Element> {
  const t = await getTranslations("analytics");
  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border">
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("title")}</h1>
      </div>
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card py-20 px-6 text-center">
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-border bg-muted text-primary">
          <Lock className="size-5" />
        </div>
        <h2 className="font-display text-lg font-semibold">{t("proOnly")}</h2>
        <p className="mt-1 mb-6 max-w-md text-sm text-muted-foreground">{t("proOnlyDescription")}</p>
        <UpgradeModal />
      </div>
    </div>
  );
}

async function AnalyticsBreakdownTable({
  rows,
  resumeTitles,
}: {
  rows: { resumeId: string; views: number; downloads: number }[];
  resumeTitles: Map<string, string>;
}): Promise<React.JSX.Element> {
  const t = await getTranslations("analytics");

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
          <BarChart3 className="size-5" />
        </div>
        <p className="font-display text-base font-semibold text-foreground">{t("noData")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("noDataDescription")}</p>
      </div>
    );
  }

  const maxViews = Math.max(1, ...rows.map((row) => row.views));

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium text-muted-foreground">
            <th className="py-3 px-5">{t("resumeName")}</th>
            <th className="py-3 px-5 text-right">{t("views")}</th>
            <th className="py-3 px-5 text-right">{t("downloads")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const pct = Math.max(4, Math.round((row.views / maxViews) * 100));
            return (
              <tr
                key={row.resumeId}
                className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors"
              >
                <td className="py-3.5 px-5">
                  <div className="space-y-1.5">
                    <Link
                      href={`/editor/${row.resumeId}`}
                      className="font-medium text-foreground hover:text-primary transition-colors"
                    >
                      {resumeTitles.get(row.resumeId) ?? t("untitled")}
                    </Link>
                    <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary/80"
                        style={{ width: `${String(pct)}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-5 text-right font-medium tabular-nums">
                  {row.views.toLocaleString()}
                </td>
                <td className="py-3.5 px-5 text-right font-medium tabular-nums text-muted-foreground">
                  {row.downloads.toLocaleString()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function AnalyticsPage(): Promise<React.JSX.Element> {
  const t = await getTranslations("analytics");
  const profile = await getProfile();
  if (!isCommunityEdition() && !profile?.is_premium) return <AnalyticsLockedView />;

  const [analytics, resumes] = await Promise.all([getAnalyticsSummary(), getResumes()]);
  const resumeTitles = new Map(resumes.map((r) => [r.id, r.title]));
  const downloadRate =
    analytics.totalViews > 0
      ? `${String(Math.round((analytics.totalDownloads / analytics.totalViews) * 100))}%`
      : "0%";

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border">
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("title")}</h1>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <EyeIcon className="size-3.5 text-primary" />
            <span>{t("totalViews")}</span>
          </div>
          <div className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums">
            {analytics.totalViews.toLocaleString()}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <DownloadIcon className="size-3.5 text-primary" />
            <span>{t("totalDownloads")}</span>
          </div>
          <div className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums">
            {analytics.totalDownloads.toLocaleString()}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <BarChart3 className="size-3.5 text-primary" />
            <span>Download rate</span>
          </div>
          <div className="mt-2 font-display text-3xl font-bold tracking-tight tabular-nums">
            {downloadRate}
          </div>
        </div>
      </div>

      <AnalyticsActivityChart daily={analytics.daily} />

      <AnalyticsDimensionGrid
        referrers={analytics.referrers}
        countries={analytics.countries}
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-semibold tracking-tight">{t("perResume")}</h2>
        </div>
        <AnalyticsBreakdownTable rows={analytics.resumes} resumeTitles={resumeTitles} />
      </div>
    </div>
  );
}
