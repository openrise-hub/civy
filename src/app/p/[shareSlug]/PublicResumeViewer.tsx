"use client";

import { AskResumeDrawer } from "@/components/public/AskResumeDrawer";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  CheckIcon,
  DownloadIcon,
  EyeIcon,
  Link2Icon,
  Maximize2Icon,
  PrinterIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { pdf } from "@react-pdf/renderer";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import type { PublicResumeData } from "@/lib/resumes/actions";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { UniversalPdf } from "@/components/pdf/UniversalPdf";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import { ResumePreview } from "@/components/preview/ResumePreview";
import { PAGE_DIMENSIONS } from "@/lib/templates/metrics";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import type { ReviewNote } from "@/lib/resumes/share-privacy";
import { PublicReviewSidebar } from "./PublicGateAndReview";

interface Props {
  resume: PublicResumeData;
  slug: string;
  viewCount?: number;
  reviewMode?: boolean;
  reviewToken?: string | undefined;
  initialReviewNotes?: ReviewNote[];
}

function PublicViewerHeader({
  title,
  viewCount,
  zoom,
  isFitMode,
  copied,
  downloading,
  downloadLabel,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onCopyLink,
  onPrint,
  onDownload,
}: {
  title: string;
  viewCount: number | undefined;
  zoom: number;
  isFitMode: boolean;
  copied: boolean;
  downloading: boolean;
  downloadLabel: string;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onCopyLink: () => void;
  onPrint: () => void;
  onDownload: () => void;
}): React.JSX.Element {
  const t = useTranslations("publicShare");

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-display font-semibold text-sm sm:text-base tracking-tight truncate">
            {title}
          </span>
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground shrink-0">
              <EyeIcon className="size-3" />
              {viewCount.toLocaleString()}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-0.5 rounded-lg border border-border bg-background p-0.5">
            <Button size="icon-xs" variant="ghost" onClick={onZoomOut} disabled={zoom <= 0.4} aria-label={t("zoomOut")}>
              <ZoomOutIcon className="size-3.5" />
            </Button>
            <button
              type="button"
              onClick={onZoomFit}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium tabular-nums text-foreground hover:bg-muted transition-colors"
            >
              <Maximize2Icon className={`size-3 ${isFitMode ? "text-primary" : "opacity-60"}`} />
              {Math.round(zoom * 100)}%
            </button>
            <Button size="icon-xs" variant="ghost" onClick={onZoomIn} disabled={zoom >= 1.8} aria-label={t("zoomIn")}>
              <ZoomInIcon className="size-3.5" />
            </Button>
          </div>

          <Button size="icon-sm" variant="outline" onClick={onCopyLink} aria-label={t("copyLink")}>
            {copied ? <CheckIcon className="size-4 text-primary" /> : <Link2Icon className="size-4" />}
          </Button>
          <Button size="icon-sm" variant="outline" onClick={onPrint} aria-label={t("print")} className="hidden sm:inline-flex">
            <PrinterIcon className="size-4" />
          </Button>
          <Button size="sm" onClick={onDownload} disabled={downloading}>
            {downloading ? (
              <ThinkingOrb state="working" size={20} aria-label={t("generatingPdf")} />
            ) : (
              <DownloadIcon className="size-4" />
            )}
            <span>{downloading ? t("generating") : downloadLabel}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

async function downloadPublicResumePdf(
  resumeData: ReturnType<typeof hydrateResumeFromRecord>,
  translations: {
    present: string;
    phone: string;
    email: string;
    image: string;
    location: string;
    website: string;
  },
): Promise<void> {
  const pdfDocument = (
    <UniversalPdf
      resume={resumeData}
      templateName={resumeData.metadata.template}
      templateConfig={resumeData.metadata.templateConfig}
      translations={translations}
    />
  );
  const blob = await pdf(pdfDocument).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sanitizePdfFilename(resumeData.personal.fullName, resumeData.title);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function useFitZoom(ref: React.RefObject<HTMLDivElement | null>, sheetWidth: number): number {
  const [fitScale, setFitScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const recalc = (): void => {
      const available = Math.max(280, el.clientWidth - 32);
      setFitScale(Math.min(1.18, Math.max(0.42, available / sheetWidth)));
    };
    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [ref, sheetWidth]);
  return fitScale;
}

function useMeasuredHeight(ref: React.RefObject<HTMLDivElement | null>): number {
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

function PublicViewerFooter({ builtWithLabel }: { builtWithLabel: string }): React.JSX.Element {
  return (
    <footer className="border-t border-border bg-card py-4 text-center print:hidden">
      <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
        <span>{builtWithLabel}</span>
        <Link href="/" className="hover:opacity-85 transition-opacity inline-flex items-center">
          <span className="inline-flex dark:hidden">
            <CivyHorizontalLockup mode="paper" markClassName="h-3.5 w-auto" textClassName="text-sm" />
          </span>
          <span className="hidden dark:inline-flex">
            <CivyHorizontalLockup mode="ink" markClassName="h-3.5 w-auto" textClassName="text-sm" />
          </span>
        </Link>
      </div>
    </footer>
  );
}

function usePublicPdfTranslations() {
  const tResume = useTranslations("resume");
  return useMemo(
    () => ({
      present: tResume("present"),
      phone: tResume("phone"),
      email: tResume("email"),
      image: tResume("image"),
      location: tResume("location"),
      website: tResume("website"),
      downloadPdf: tResume("downloadPdf"),
      builtWith: tResume("builtWith"),
    }),
    [tResume],
  );
}

function resolveViewerTitle(
  fullName: string,
  jobTitle: string | undefined,
  fallback: string,
): string {
  if (!fullName) return fallback;
  return jobTitle ? `${fullName} - ${jobTitle}` : fullName;
}

function resolveCandidateLabel(fullName: string, fallback: string): string {
  return fullName.trim().length > 0 ? fullName : fallback;
}

function PublicCanvasStage({
  viewportRef,
  sheetRef,
  scaledWidth,
  scaledHeight,
  sheetWidth,
  effectiveZoom,
  resumeData,
}: {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  sheetRef: React.RefObject<HTMLDivElement | null>;
  scaledWidth: number;
  scaledHeight: number | undefined;
  sheetWidth: number;
  effectiveZoom: number;
  resumeData: ReturnType<typeof hydrateResumeFromRecord>;
}): React.JSX.Element {
  return (
    <main ref={viewportRef} className="flex-1 overflow-x-auto overflow-y-visible px-4 pt-4 pb-10 civy-view-enter print:overflow-visible print:p-0">
      <div
        className="mx-auto print:w-auto! print:h-auto!"
        style={{ width: `${String(scaledWidth)}px`, ...(scaledHeight ? { height: `${String(scaledHeight)}px` } : {}) }}
      >
        <div
          ref={sheetRef}
          data-print-sheet="true"
          className="origin-top-left transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none print:w-auto! print:transform-none!"
          style={{ width: `${String(sheetWidth)}px`, transform: `scale(${String(effectiveZoom)})` }}
        >
          <ResumePreview resume={resumeData} />
        </div>
      </div>
    </main>
  );
}

export function PublicResumeViewer({
  resume,
  slug,
  viewCount,
  reviewMode = false,
  reviewToken,
  initialReviewNotes = [],
}: Props): React.JSX.Element {
  const t = useTranslations("publicShare");
  const translations = usePublicPdfTranslations();
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const resumeData = useMemo(
    () => hydrateResumeFromRecord({ id: resume.id, title: resume.title, isPublic: true, data: resume.data }),
    [resume],
  );
  const sheetWidth = useMemo(() => {
    const cfg = resolveTemplateConfig(resumeData.metadata.template || "modern", resumeData.metadata.templateConfig);
    return PAGE_DIMENSIONS[cfg.page.size].width;
  }, [resumeData.metadata.template, resumeData.metadata.templateConfig]);
  const fitScale = useFitZoom(viewportRef, sheetWidth);
  const sheetHeight = useMeasuredHeight(sheetRef);
  const effectiveZoom = manualZoom ?? fitScale;
  const scaledWidth = Math.round(sheetWidth * effectiveZoom);
  const scaledHeight = sheetHeight > 0 ? Math.round(sheetHeight * effectiveZoom) : undefined;
  const displayTitle = resolveViewerTitle(resumeData.personal.fullName, resumeData.personal.jobTitle, resume.title);
  const candidateLabel = resolveCandidateLabel(resumeData.personal.fullName, resume.title);

  const handleDownload = async (): Promise<void> => {
    setDownloading(true);
    try { await downloadPublicResumePdf(resumeData, translations); }
    catch { toastManager.add({ type: "error", title: t("failedPdf") }); }
    finally { setDownloading(false); }
  };

  const handleCopyLink = (): void => {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      toastManager.add({ type: "success", title: t("linkCopied") });
      setTimeout(() => { setCopied(false); }, 2000);
    });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--civy-desk)] text-foreground">
      <PublicViewerHeader
        title={displayTitle}
        viewCount={viewCount}
        zoom={effectiveZoom}
        isFitMode={manualZoom === null}
        copied={copied}
        downloading={downloading}
        downloadLabel={translations.downloadPdf}
        onZoomIn={() => { setManualZoom(Math.min(1.8, Number((effectiveZoom + 0.1).toFixed(2)))); }}
        onZoomOut={() => { setManualZoom(Math.max(0.4, Number((effectiveZoom - 0.1).toFixed(2)))); }}
        onZoomFit={() => { setManualZoom(null); }}
        onCopyLink={handleCopyLink}
        onPrint={() => { window.print(); }}
        onDownload={() => { void handleDownload(); }}
      />
      <div className="flex flex-1 flex-col lg:flex-row">
        <PublicCanvasStage
          viewportRef={viewportRef}
          sheetRef={sheetRef}
          scaledWidth={scaledWidth}
          scaledHeight={scaledHeight}
          sheetWidth={sheetWidth}
          effectiveZoom={effectiveZoom}
          resumeData={resumeData}
        />
        {reviewMode && reviewToken ? (
          <PublicReviewSidebar slug={slug} reviewToken={reviewToken} sectionTitles={resumeData.sections.map((s) => s.title)} initialNotes={initialReviewNotes} />
        ) : null}
      </div>
      <PublicViewerFooter builtWithLabel={translations.builtWith} />
      <AskResumeDrawer slug={slug} candidateName={candidateLabel} />
    </div>
  );
}
