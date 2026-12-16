"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { CrownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import { useUser } from "@/contexts/UserContext";
import { isProTemplate } from "@/constants/limits";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { PAGE_DIMENSIONS } from "@/lib/templates/metrics";
import {
  applyAutoFitStep,
  detectFitLevel,
} from "@/lib/templates/layout-presets";
import { ResumePreview } from "@/components/preview/ResumePreview";
import { FloatingCanvasDock } from "@/components/editor/FloatingCanvasDock";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import {
  AtsReviewDrawer,
  requestAtsAnalysis,
  type AtsAnalysisResult,
} from "@/components/editor/AtsReviewDrawer";
import { AntiSlopDrawer } from "@/components/editor/AntiSlopDrawer";

function useCanvasFitScale(
  ref: React.RefObject<HTMLDivElement | null>,
  sheetWidth: number,
): number {
  const [fitScale, setFitScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const recalc = (): void => {
      const available = Math.max(260, el.clientWidth - 48);
      setFitScale(Math.min(1.22, Math.max(0.42, available / sheetWidth)));
    };
    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [ref, sheetWidth]);
  return fitScale;
}

function useMeasuredSheetHeight(ref: React.RefObject<HTMLDivElement | null>): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (): void => { setHeight(el.offsetHeight); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [ref]);
  return height;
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
  sheetWidth,
  effectiveZoom,
  showGuides,
  onPageCountChange,
  onSelectSection,
}: {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  sheetWidth: number;
  effectiveZoom: number;
  showGuides: boolean;
  onPageCountChange: (count: number) => void;
  onSelectSection: (target: string) => void;
}): React.JSX.Element {
  const resume = useResumeStore((state) => state.resume);
  const activeSectionId = useResumeStore((state) => state.activeSectionId);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetHeight = useMeasuredSheetHeight(sheetRef);
  const scaledWidth = Math.round(sheetWidth * effectiveZoom);
  const scaledHeight = sheetHeight > 0 ? Math.round(sheetHeight * effectiveZoom) : undefined;

  return (
    <div ref={viewportRef} className="flex-1 overflow-auto px-4 pt-3 pb-20">
      <div
        className="mx-auto"
        style={{
          width: `${String(scaledWidth)}px`,
          ...(scaledHeight ? { height: `${String(scaledHeight)}px` } : {}),
        }}
      >
        <div
          ref={sheetRef}
          className="origin-top-left transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{ width: `${String(sheetWidth)}px`, transform: `scale(${String(effectiveZoom)})` }}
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
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [analyzing, setAnalyzing] = useState(false);
  const [atsResult, setAtsResult] = useState<AtsAnalysisResult | null>(null);
  const [atsOpen, setAtsOpen] = useState(false);
  const [antiSlopOpen, setAntiSlopOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const resume = useResumeStore((state) => state.resume);
  const updateMetadata = useResumeStore((state) => state.updateMetadata);
  const requestFocus = useResumeStore((state) => state.requestFocus);
  const { isPremium } = useUser();
  const ta = useTranslations("ai");
  const tPreview = useTranslations("editor.preview");
  const locale = useLocale();
  const resolvedConfig = useMemo(
    () => resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig),
    [resume.metadata.template, resume.metadata.templateConfig],
  );
  const sheetWidth = PAGE_DIMENSIONS[resolvedConfig.page.size].width;
  const fitScale = useCanvasFitScale(viewportRef, sheetWidth);
  const isPreviewingLockedPro = !isPremium && isProTemplate(resume.metadata.template || "modern");
  const effectiveZoom = manualZoom ?? fitScale;
  useCanvasZoomShortcuts(effectiveZoom, setManualZoom);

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
        sheetWidth={sheetWidth}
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
        onOpenAntiSlop={() => { setAntiSlopOpen(true); }}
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

      <AntiSlopDrawer open={antiSlopOpen} onOpenChange={setAntiSlopOpen} />

      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}
