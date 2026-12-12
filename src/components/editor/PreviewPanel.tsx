"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  Maximize2Icon,
  RulerIcon,
  SearchCheckIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetHeader, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import { ResumePreview } from "@/components/preview/ResumePreview";

const SHEET_WIDTH = 794;

interface AtsAnalysisResult {
  score: number;
  rewrittenResume: string;
  topIssues: string[];
  keywordGaps: string[];
  matchVerdict?: string;
}

interface AtsApiResponse extends Partial<AtsAnalysisResult> {
  error?: string;
}

function FloatingCanvasDock({
  effectiveZoom,
  isFitMode,
  showGuides,
  analyzing,
  onZoomOut,
  onZoomFit,
  onZoomIn,
  onToggleGuides,
  onOpenAts,
}: {
  effectiveZoom: number;
  isFitMode: boolean;
  showGuides: boolean;
  analyzing: boolean;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoomIn: () => void;
  onToggleGuides: () => void;
  onOpenAts: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
      <div className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md">
        <Button size="icon-xs" variant="ghost" onClick={onZoomOut} disabled={effectiveZoom <= 0.4} aria-label={t("zoom")}>
          <ZoomOutIcon className="size-3.5" />
        </Button>
        <button
          type="button"
          onClick={onZoomFit}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium tabular-nums text-foreground hover:bg-muted transition-colors"
          title={t("resetZoom")}
        >
          <Maximize2Icon className={`size-3 ${isFitMode ? "text-primary" : "opacity-60"}`} />
          <span>{Math.round(effectiveZoom * 100)}%</span>
        </button>
        <Button size="icon-xs" variant="ghost" onClick={onZoomIn} disabled={effectiveZoom >= 1.8} aria-label={t("zoom")}>
          <ZoomInIcon className="size-3.5" />
        </Button>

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

        <Button
          size="xs"
          variant="ghost"
          onClick={onOpenAts}
          disabled={analyzing}
          className="text-xs font-medium"
        >
          {analyzing ? (
            <ThinkingOrb state="searching" size={20} aria-label="Analyzing resume" />
          ) : (
            <SearchCheckIcon className="size-3.5 text-primary" />
          )}
          <span>{t("atsCheck")}</span>
        </Button>
      </div>
    </div>
  );
}

function AtsResultSection({
  result,
  originalText,
}: {
  result: AtsAnalysisResult;
  originalText: string;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const isStrong = result.score >= 70;

  return (
    <div className="space-y-5 text-sm mt-5 pt-5 border-t border-border">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-muted-foreground">{t("atsScore")}</span>
        <span className={`font-display text-2xl font-bold tabular-nums ${isStrong ? "text-primary" : "text-warning"}`}>
          {result.score} / 100
        </span>
      </div>

      {result.matchVerdict ? (
        <div className="rounded-lg border border-border bg-muted/50 px-3.5 py-2.5 text-sm text-foreground leading-relaxed">
          {result.matchVerdict}
        </div>
      ) : null}

      {result.keywordGaps.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">{t("atsKeywordGaps")}</p>
          <div className="flex flex-wrap gap-1.5">
            {result.keywordGaps.map((kw, i) => (
              <span key={i} className="rounded-md border border-destructive/30 bg-destructive/10 text-destructive px-2 py-0.5 text-xs font-medium">
                {kw}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {result.topIssues.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">{t("atsTopIssues")}</p>
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            {result.topIssues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.rewrittenResume ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">{t("atsRewritten")}</p>
          <p className="text-xs text-muted-foreground">{t("atsPreviewNote")}</p>
          <div className="grid grid-cols-1 gap-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3 max-h-56 overflow-y-auto">
              <p className="text-[11px] font-medium text-muted-foreground mb-1">{t("atsOriginal")}</p>
              <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground leading-relaxed">{originalText}</pre>
            </div>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 max-h-64 overflow-y-auto">
              <p className="text-[11px] font-medium text-primary mb-1">{t("atsRewritten")}</p>
              <pre className="text-xs whitespace-pre-wrap font-mono text-foreground leading-relaxed">{result.rewrittenResume}</pre>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function toAtsResult(data: AtsApiResponse, score: number): AtsAnalysisResult {
  return {
    score,
    rewrittenResume: data.rewrittenResume ?? "",
    topIssues: data.topIssues ?? [],
    keywordGaps: data.keywordGaps ?? [],
    ...(data.matchVerdict ? { matchVerdict: data.matchVerdict } : {}),
  };
}

async function requestAtsAnalysis(
  resumeText: string,
  jobDescription: string,
  locale: string,
): Promise<{ ok: true; result: AtsAnalysisResult } | { ok: false; errorKey: string }> {
  try {
    const res = await fetch("/api/ai/ats-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resumeText,
        jobDescription: jobDescription.trim() || undefined,
        locale,
      }),
    });
    const data = (await res.json()) as AtsApiResponse;
    if (!res.ok || data.error || typeof data.score !== "number") {
      return { ok: false, errorKey: data.error ?? "aiErrorAtsAnalysis" };
    }
    return { ok: true, result: toAtsResult(data, data.score) };
  } catch {
    return { ok: false, errorKey: "aiErrorAtsAnalysis" };
  }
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

function AtsReviewDrawer({
  open,
  onOpenChange,
  jobDescription,
  onJobDescriptionChange,
  analyzing,
  onRun,
  atsResult,
  originalText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  analyzing: boolean;
  onRun: () => void;
  atsResult: AtsAnalysisResult | null;
  originalText: string;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPopup side="right" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t("atsAnalysis")}</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <div className="space-y-3">
            <textarea
              value={jobDescription}
              onChange={(e) => { onJobDescriptionChange(e.target.value); }}
              placeholder={t("atsJobDescriptionPlaceholder")}
              rows={4}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary resize-none"
            />
            <Button onClick={onRun} disabled={analyzing} className="w-full">
              {analyzing ? (
                <ThinkingOrb state="searching" size={20} aria-label="Analyzing resume" />
              ) : (
                <SearchCheckIcon className="size-4" />
              )}
              {analyzing ? t("atsCheckRunning") : t("atsCheckRun")}
            </Button>
          </div>
          {atsResult ? <AtsResultSection result={atsResult} originalText={originalText} /> : null}
        </div>
      </SheetPopup>
    </Sheet>
  );
}

export function PreviewPanel(): React.JSX.Element {
  const viewportRef = useRef<HTMLDivElement>(null);
  const fitScale = useCanvasFitScale(viewportRef);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [atsResult, setAtsResult] = useState<AtsAnalysisResult | null>(null);
  const [atsOpen, setAtsOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const resume = useResumeStore((state) => state.resume);
  const activeSectionId = useResumeStore((state) => state.activeSectionId);
  const ta = useTranslations("ai");
  const locale = useLocale();

  const effectiveZoom = manualZoom ?? fitScale;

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
      <div ref={viewportRef} className="flex-1 overflow-auto px-4 pt-6 pb-20">
        <div className="flex justify-center" style={{ minWidth: `${String(Math.round(SHEET_WIDTH * effectiveZoom))}px` }}>
          <div
            className="origin-top civy-paper-shadow transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ width: `${String(SHEET_WIDTH)}px`, transform: `scale(${String(effectiveZoom)})` }}
          >
            <ResumePreview resume={resume} activeSectionId={activeSectionId} showGuides={showGuides} />
          </div>
        </div>
      </div>

      <FloatingCanvasDock
        effectiveZoom={effectiveZoom}
        isFitMode={manualZoom === null}
        showGuides={showGuides}
        analyzing={analyzing}
        onZoomOut={() => { setManualZoom(Math.max(0.4, Number((effectiveZoom - 0.1).toFixed(2)))); }}
        onZoomFit={() => { setManualZoom(null); }}
        onZoomIn={() => { setManualZoom(Math.min(1.8, Number((effectiveZoom + 0.1).toFixed(2)))); }}
        onToggleGuides={() => { setShowGuides((prev) => !prev); }}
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
    </div>
  );
}
