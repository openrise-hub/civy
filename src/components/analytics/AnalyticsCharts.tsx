import type * as React from "react";
import { Globe2Icon, Link2Icon, TrendingUpIcon } from "lucide-react";
import type { DailyAnalyticsPoint, DimensionCount } from "@/lib/analytics/actions";

export function AnalyticsActivityChart({
  daily,
}: {
  daily: DailyAnalyticsPoint[];
}): React.JSX.Element {
  const maxVal = Math.max(1, ...daily.map((d) => d.views + d.downloads));
  const totalRecent = daily.reduce((acc, d) => acc + d.views + d.downloads, 0);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <TrendingUpIcon className="size-4 text-primary" />
          <h2 className="font-display text-base font-semibold tracking-tight">
            14-day activity
          </h2>
        </div>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {totalRecent.toLocaleString()} events
        </span>
      </div>

      <div className="p-5">
        <div className="flex h-36 items-end gap-1.5 sm:gap-2">
          {daily.map((point) => {
            const total = point.views + point.downloads;
            const heightPct = total > 0 ? Math.max(8, Math.round((total / maxVal) * 100)) : 4;
            return (
              <div
                key={point.date}
                className="group relative flex flex-1 flex-col items-center justify-end h-full"
                title={`${point.label}: ${String(point.views)} views, ${String(point.downloads)} downloads`}
              >
                <div className="w-full flex items-end justify-center h-full">
                  <div
                    className={`w-full max-w-8 rounded-t-md transition-colors ${
                      total > 0
                        ? "bg-primary/80 group-hover:bg-primary"
                        : "bg-muted"
                    }`}
                    style={{ height: `${String(heightPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>{daily[0]?.label ?? ""}</span>
          <span>{daily[Math.floor(daily.length / 2)]?.label ?? ""}</span>
          <span>{daily[daily.length - 1]?.label ?? ""}</span>
        </div>
      </div>
    </div>
  );
}

function DimensionBreakdownCard({
  title,
  emptyText,
  items,
  icon: Icon,
}: {
  title: string;
  emptyText: string;
  items: DimensionCount[];
  icon: React.ComponentType<{ className?: string }>;
}): React.JSX.Element {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
        <Icon className="size-4 text-primary" />
        <h2 className="font-display text-sm font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="p-5">
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">{emptyText}</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const pct = Math.max(6, Math.round((item.count / max) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground truncate">{item.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {item.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary/80"
                      style={{ width: `${String(pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function AnalyticsDimensionGrid({
  referrers,
  countries,
}: {
  referrers: DimensionCount[];
  countries: DimensionCount[];
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DimensionBreakdownCard
        title="Top traffic sources"
        emptyText="Share your link or QR code to see where visits come from."
        items={referrers}
        icon={Link2Icon}
      />
      <DimensionBreakdownCard
        title="Top locations"
        emptyText="Country insights appear automatically once public views arrive."
        items={countries}
        icon={Globe2Icon}
      />
    </div>
  );
}
