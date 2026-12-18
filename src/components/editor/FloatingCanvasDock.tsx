"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import {
  Maximize2Icon,
  Minimize2Icon,
  RulerIcon,
  SearchCheckIcon,
  ShieldAlertIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";

function CanvasZoomControls({
  effectiveZoom,
  isFitMode,
  onZoomOut,
  onZoomFit,
  onZoomIn,
}: {
  effectiveZoom: number;
  isFitMode: boolean;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoomIn: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <>
      <Button size="icon-xs" variant="ghost" onClick={onZoomOut} disabled={effectiveZoom <= 0.4} aria-label={t("zoom")}>
        <ZoomOutIcon className="size-3.5" />
      </Button>
      <button
        type="button"
        onClick={onZoomFit}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium tabular-nums text-foreground hover:bg-muted transition-colors"
        title={`${t("resetZoom")} (Ctrl+0)`}
      >
        <Maximize2Icon className={`size-3 ${isFitMode ? "text-primary" : "opacity-60"}`} />
        <span>{Math.round(effectiveZoom * 100)}%</span>
      </button>
      <Button size="icon-xs" variant="ghost" onClick={onZoomIn} disabled={effectiveZoom >= 1.8} aria-label={t("zoom")}>
        <ZoomInIcon className="size-3.5" />
      </Button>
    </>
  );
}

export function FloatingCanvasDock({
  effectiveZoom,
  isFitMode,
  showGuides,
  pageCount,
  analyzing,
  onZoomOut,
  onZoomFit,
  onZoomIn,
  onToggleGuides,
  onFitOnePage,
  onOpenAts,
  onOpenAntiSlop,
}: {
  effectiveZoom: number;
  isFitMode: boolean;
  showGuides: boolean;
  pageCount: number;
  analyzing: boolean;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoomIn: () => void;
  onToggleGuides: () => void;
  onFitOnePage: () => void;
  onOpenAts: () => void;
  onOpenAntiSlop: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
      <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md">
        <CanvasZoomControls
          effectiveZoom={effectiveZoom}
          isFitMode={isFitMode}
          onZoomOut={onZoomOut}
          onZoomFit={onZoomFit}
          onZoomIn={onZoomIn}
        />

        <span className="mx-0.5 h-4 w-px bg-border" />

        <span
          className={`px-2 py-0.5 text-[11px] font-medium tabular-nums ${
            pageCount > 1 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
          }`}
        >
          {t("pageCount", { count: pageCount })}
          {pageCount > 1 ? ` ${t("overflowTag")}` : ""}
        </span>

        {pageCount > 1 ? (
          <Button
            size="xs"
            variant="ghost"
            onClick={onFitOnePage}
            className="text-xs font-medium text-primary"
            title={t("fitOnePageTitle")}
          >
            <Minimize2Icon className="size-3" />
            <span>{t("fitOnePage")}</span>
          </Button>
        ) : null}

        <span className="mx-0.5 h-4 w-px bg-border" />

        <Button
          size="icon-xs"
          variant={showGuides ? "secondary" : "ghost"}
          onClick={onToggleGuides}
          aria-label={t("showGuides")}
          title={t("showGuides")}
        >
          <RulerIcon className={`size-3.5 ${showGuides ? "text-primary" : ""}`} />
        </Button>

        <span className="mx-0.5 h-4 w-px bg-border" />

        <Button size="xs" variant="ghost" onClick={onOpenAts} disabled={analyzing} className="text-xs font-medium">
          {analyzing ? (
            <ThinkingOrb state="searching" size={20} aria-label={t("analyzingAria")} />
          ) : (
            <SearchCheckIcon className="size-3.5 text-primary" />
          )}
          <span>{t("atsCheck")}</span>
        </Button>

        <Button size="xs" variant="ghost" onClick={onOpenAntiSlop} className="text-xs font-medium">
          <ShieldAlertIcon className="size-3.5 text-primary" />
          <span>{t("signalAudit")}</span>
        </Button>
      </div>
    </div>
  );
}
