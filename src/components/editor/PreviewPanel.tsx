"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { ZoomInIcon, ZoomOutIcon, RulerIcon, SearchCheckIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toastManager } from "@/components/ui/toast";
import { useResumeStore } from "@/stores/useResumeStore";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import { DownloadButton } from "@/components/editor/DownloadButton";
import { ResumePreview } from "@/components/preview/ResumePreview";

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

function PreviewToolbar({
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  showGuides,
  onToggleGuides,
  analyzing,
  onATSCheck,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  analyzing: boolean;
  onATSCheck: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");

  return (
    <div className="flex items-center justify-between border-b bg-background px-4 py-3">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-muted/30 rounded-lg p-1">
          <Button size="icon-sm" variant="ghost" onClick={onZoomOut} disabled={zoom <= 0.5} aria-label={t("zoom")}>
            <ZoomOutIcon className="size-4" />
          </Button>
          <button
            type="button"
            onClick={onZoomReset}
            className="text-[10px] font-medium w-12 hover:text-primary transition-colors text-center t-tt"
            data-tooltip={t("resetZoom")}
          >
            {Math.round(zoom * 100)}%
          </button>
          <Button size="icon-sm" variant="ghost" onClick={onZoomIn} disabled={zoom >= 2} aria-label={t("zoom")}>
            <ZoomInIcon className="size-4" />
          </Button>
        </div>
        <Button
          size="icon-sm"
          variant={showGuides ? "secondary" : "ghost"}
          onClick={onToggleGuides}
          aria-label={t("showGuides")}
          data-tooltip={t("showGuides")}
          className="t-tt"
        >
          <RulerIcon className="size-4" />
        </Button>
        <DownloadButton variant="outline" size="sm" />
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={onATSCheck}
          disabled={analyzing}
          aria-label={t("atsCheck")}
          data-tooltip={t("atsCheck")}
          className="t-tt"
        >
          {analyzing ? (
            <ThinkingOrb state="searching" size={20} aria-label="Analyzing resume" />
          ) : (
            <SearchCheckIcon className="size-4" />
          )}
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
    <div className="space-y-4 text-sm mt-4">
      <div className="flex items-center gap-2">
        <span className="font-semibold">{t("atsScore")}:</span>
        <span className={isStrong ? "text-green-600 font-bold text-lg" : "text-amber-600 font-bold text-lg"}>
          {result.score}/100
        </span>
      </div>

      {result.matchVerdict ? (
        <div className={`rounded-lg px-3 py-2 text-sm ${isStrong ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          {result.matchVerdict}
        </div>
      ) : null}

      {result.keywordGaps.length > 0 ? (
        <div>
          <p className="font-semibold mb-1">{t("atsKeywordGaps")}:</p>
          <div className="flex flex-wrap gap-1">
            {result.keywordGaps.map((kw, i) => (
              <span key={i} className="rounded-full bg-red-50 text-red-700 px-2 py-0.5 text-xs font-medium">
                {kw}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {result.topIssues.length > 0 ? (
        <div>
          <p className="font-semibold mb-1">{t("atsTopIssues")}:</p>
          <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
            {result.topIssues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.rewrittenResume ? (
        <div>
          <p className="font-semibold mb-1">{t("atsRewritten")}</p>
          <p className="text-xs text-muted-foreground mb-2">{t("atsPreviewNote")}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border bg-muted/20 p-3 max-h-80 overflow-y-auto">
              <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">{t("atsOriginal")}</p>
              <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground leading-relaxed">{originalText}</pre>
            </div>
            <div className="rounded-lg border bg-primary/5 p-3 max-h-80 overflow-y-auto">
              <p className="text-xs font-semibold text-primary mb-1 uppercase tracking-wider">{t("atsRewritten")}</p>
              <pre className="text-xs whitespace-pre-wrap font-mono leading-relaxed">{result.rewrittenResume}</pre>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function toAtsAnalysisResult(data: AtsApiResponse, score: number): AtsAnalysisResult {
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
    return { ok: true, result: toAtsAnalysisResult(data, data.score) };
  } catch {
    return { ok: false, errorKey: "aiErrorAtsAnalysis" };
  }
}

export function PreviewPanel(): React.JSX.Element {
  const [zoom, setZoom] = useState(1);
  const [showGuides, setShowGuides] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [atsResult, setAtsResult] = useState<AtsAnalysisResult | null>(null);
  const [atsOpen, setAtsOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const resume = useResumeStore((state) => state.resume);
  const activeSectionId = useResumeStore((state) => state.activeSectionId);
  const t = useTranslations("editor.preview");
  const ta = useTranslations("ai");
  const locale = useLocale();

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
    <div className="flex h-full flex-col bg-muted/50">
      <PreviewToolbar
        zoom={zoom}
        onZoomIn={() => { setZoom((prev) => Math.min(prev + 0.1, 2)); }}
        onZoomOut={() => { setZoom((prev) => Math.max(prev - 0.1, 0.5)); }}
        onZoomReset={() => { setZoom(1); }}
        showGuides={showGuides}
        onToggleGuides={() => { setShowGuides((prev) => !prev); }}
        analyzing={analyzing}
        onATSCheck={() => { void handleATSCheck(); }}
      />

      <div className="flex-1 overflow-auto bg-muted/50">
        <div style={{ display: "flex", justifyContent: "center", minWidth: "fit-content" }}>
          <div style={{ transform: `scale(${String(zoom)})`, transformOrigin: "top center", transition: "transform 0.15s ease" }}>
            <ResumePreview resume={resume} activeSectionId={activeSectionId} showGuides={showGuides} />
          </div>
        </div>
      </div>

      <Dialog open={atsOpen} onOpenChange={setAtsOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("atsAnalysis")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <textarea
              value={jobDescription}
              onChange={(e) => { setJobDescription(e.target.value); }}
              placeholder={t("atsJobDescriptionPlaceholder")}
              rows={3}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
            <Button onClick={() => { void handleATSCheck(); }} disabled={analyzing} className="w-full" size="sm">
              {analyzing ? (
                <ThinkingOrb state="searching" size={20} aria-label="Analyzing resume" />
              ) : (
                <SearchCheckIcon className="size-4 mr-2" />
              )}
              {analyzing ? t("atsCheckRunning") : t("atsCheckRun")}
            </Button>
          </div>
          {atsResult ? (
            <AtsResultSection result={atsResult} originalText={serializeResumeToText(resume)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
