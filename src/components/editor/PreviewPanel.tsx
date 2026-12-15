"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  CrownIcon,
  Maximize2Icon,
  Minimize2Icon,
  RulerIcon,
  SearchCheckIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import { useUser } from "@/contexts/UserContext";
import { isProTemplate } from "@/constants/limits";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import {
  applyAutoFitStep,
  detectFitLevel,
} from "@/lib/templates/layout-presets";
import { ResumePreview } from "@/components/preview/ResumePreview";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import {
  AtsReviewDrawer,
  requestAtsAnalysis,
  type AtsAnalysisResult,
} from "@/components/editor/AtsReviewDrawer";

const SHEET_WIDTH = 794;

function FloatingCanvasDock({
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
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
      <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 rounded-xl border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md">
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
      </div>
    </div>
  );
}

function useCanvasFitScale(ref: React.RefObject<HTMLDivElement | null>): number {
  const [fitScale, setFitScale] = useState(0.85);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const recalc = (): void => {
      const available = Math.max(260, el.clientWidth - 48);
      setFitScale(Math.min(1.15, Math.max(0.36, available / SHEET_WIDTH)));
    };
    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [ref]);
  return fitScale;
}

function useCanvasZoomShortcuts(
  effectiveZoom: number,
  setManualZoom: (next: number | null) => void,
): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!event.metaKey && !event.ctrlKey) return;
      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        setManualZoom(Math.min(1.8, Number((effectiveZoom + 0.1).toFixed(2))));
      } else if (event.key === "-") {
        event.preventDefault();
        setManualZoom(Math.max(0.4, Number((effectiveZoom - 0.1).toFixed(2))));
      } else if (event.key === "0") {
        event.preventDefault();
        setManualZoom(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); };
  }, [effectiveZoom, setManualZoom]);
}

function runAutoFitOnePage(
  resolvedConfig: ReturnType<typeof resolveTemplateConfig>,
  currentOverride: ReturnType<typeof useResumeStore.getState>["resume"]["metadata"]["templateConfig"],
  updateMetadata: ReturnType<typeof useResumeStore.getState>["updateMetadata"],
  tPreview: (key: string, values?: Record<string, string | number>) => string,
): void {
  const currentLevel = detectFitLevel(resolvedConfig);
  if (currentLevel >= 3) {
    toastManager.add({
      type: "info",
      title: tPreview("maxCompactTitle"),
      description: tPreview("maxCompactDesc"),
    });
    return;
  }
  const nextLevel = (currentLevel + 1) as 1 | 2 | 3;
  updateMetadata({
    templateConfig: applyAutoFitStep(resolvedConfig, currentOverride, nextLevel),
  });
  toastManager.add({ type: "success", title: tPreview("tightenedLayout", { level: nextLevel }) });
}

function ProTemplateBanner({
  onUpgrade,
}: {
  onUpgrade: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/20 bg-primary/10 px-4 py-2 text-xs">
      <div className="flex items-center gap-2 text-foreground">
        <CrownIcon className="size-3.5 shrink-0 text-primary" />
        <span className="font-medium">
          {t("proTemplateBanner")}
        </span>
      </div>
      <Button size="xs" onClick={onUpgrade} className="civy-press shrink-0">
        {t("upgradeToPro")}
      </Button>
    </div>
  );
}

function PreviewCanvasViewport({
  viewportRef,
  effectiveZoom,
  showGuides,
  onPageCountChange,
  onSelectSection,
}: {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  effectiveZoom: number;
  showGuides: boolean;
  onPageCountChange: (count: number) => void;
  onSelectSection: (target: string) => void;
}): React.JSX.Element {
  const resume = useResumeStore((state) => state.resume);
  const activeSectionId = useResumeStore((state) => state.activeSectionId);

  return (
    <div ref={viewportRef} className="flex-1 overflow-auto px-4 pt-6 pb-20">
      <div className="flex justify-center" style={{ minWidth: `${String(Math.round(SHEET_WIDTH * effectiveZoom))}px` }}>
        <div
          className="origin-top civy-paper-shadow transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ width: `${String(SHEET_WIDTH)}px`, transform: `scale(${String(effectiveZoom)})` }}
        >
          <ResumePreview
            resume={resume}
            activeSectionId={activeSectionId}
            showGuides={showGuides}
            onPageCountChange={onPageCountChange}
            onSelectSection={onSelectSection}
          />
        </div>
      </div>
    </div>
  );
}

export function PreviewPanel({
  onSwitchToEdit,
}: {
  onSwitchToEdit?: () => void;
}): React.JSX.Element {
  const viewportRef = useRef<HTMLDivElement>(null);
  const fitScale = useCanvasFitScale(viewportRef);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [analyzing, setAnalyzing] = useState(false);
  const [atsResult, setAtsResult] = useState<AtsAnalysisResult | null>(null);
  const [atsOpen, setAtsOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const resume = useResumeStore((state) => state.resume);
  const updateMetadata = useResumeStore((state) => state.updateMetadata);
  const requestFocus = useResumeStore((state) => state.requestFocus);
  const { isPremium } = useUser();
  const ta = useTranslations("ai");
  const tPreview = useTranslations("editor.preview");
  const locale = useLocale();
  const isPreviewingLockedPro = !isPremium && isProTemplate(resume.metadata.template || "modern");
  const effectiveZoom = manualZoom ?? fitScale;
  useCanvasZoomShortcuts(effectiveZoom, setManualZoom);

  const resolvedConfig = useMemo(
    () => resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig),
    [resume.metadata.template, resume.metadata.templateConfig],
  );

  const handleATSCheck = async (): Promise<void> => {
    setAnalyzing(true);
    const outcome = await requestAtsAnalysis(serializeResumeToText(resume), jobDescription, locale);
    setAnalyzing(false);
    if (!outcome.ok) {
      toastManager.add({ type: "error", title: ta(outcome.errorKey) || outcome.errorKey });
      return;
    }
    setAtsResult(outcome.result);
    setAtsOpen(true);
  };

  return (
    <div className="relative flex h-full flex-col bg-[var(--civy-desk)]">
      {isPreviewingLockedPro ? (
        <ProTemplateBanner onUpgrade={() => { setUpgradeOpen(true); }} />
      ) : null}

      <PreviewCanvasViewport
        viewportRef={viewportRef}
        effectiveZoom={effectiveZoom}
        showGuides={showGuides}
        onPageCountChange={setPageCount}
        onSelectSection={(target) => {
          requestFocus(target);
          onSwitchToEdit?.();
        }}
      />

      <FloatingCanvasDock
        effectiveZoom={effectiveZoom}
        isFitMode={manualZoom === null}
        showGuides={showGuides}
        pageCount={pageCount}
        analyzing={analyzing}
        onZoomOut={() => { setManualZoom(Math.max(0.4, Number((effectiveZoom - 0.1).toFixed(2)))); }}
        onZoomFit={() => { setManualZoom(null); }}
        onZoomIn={() => { setManualZoom(Math.min(1.8, Number((effectiveZoom + 0.1).toFixed(2)))); }}
        onToggleGuides={() => { setShowGuides((prev) => !prev); }}
        onFitOnePage={() => { runAutoFitOnePage(resolvedConfig, resume.metadata.templateConfig, updateMetadata, tPreview); }}
        onOpenAts={() => { setAtsOpen(true); }}
      />

      <AtsReviewDrawer
        open={atsOpen}
        onOpenChange={setAtsOpen}
        jobDescription={jobDescription}
        onJobDescriptionChange={setJobDescription}
        analyzing={analyzing}
        onRun={() => { void handleATSCheck(); }}
        atsResult={atsResult}
        originalText={serializeResumeToText(resume)}
      />

      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}
