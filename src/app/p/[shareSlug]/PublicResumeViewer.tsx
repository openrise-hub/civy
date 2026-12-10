"use client";

import type * as React from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { DownloadIcon, EyeIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { pdf } from "@react-pdf/renderer";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import type { PublicResumeData } from "@/lib/resumes/actions";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { UniversalPdf } from "@/components/pdf/UniversalPdf";
import { CivyWordmark } from "@/components/brand/CivyLogo";
import { ResumePreview } from "@/components/preview/ResumePreview";

interface Props {
  resume: PublicResumeData;
  viewCount?: number;
}

function PublicViewerHeader({
  title,
  viewCount,
  zoom,
  downloading,
  downloadLabel,
  onZoomIn,
  onZoomOut,
  onDownload,
}: {
  title: string;
  viewCount: number | undefined;
  zoom: number;
  downloading: boolean;
  downloadLabel: string;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onDownload: () => void;
}): React.JSX.Element {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold truncate">{title}</span>
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <EyeIcon className="size-3" />
              {viewCount.toLocaleString()}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-muted/30 rounded-lg p-1">
            <Button size="icon-sm" variant="ghost" onClick={onZoomOut} disabled={zoom <= 0.3}>
              <ZoomOutIcon className="size-4" />
            </Button>
            <span className="text-[10px] font-medium w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <Button size="icon-sm" variant="ghost" onClick={onZoomIn} disabled={zoom >= 2}>
              <ZoomInIcon className="size-4" />
            </Button>
          </div>
          <Button size="sm" variant="outline" onClick={onDownload} disabled={downloading}>
            {downloading ? (
              <ThinkingOrb state="working" size={20} aria-label="Generating PDF" />
            ) : (
              <DownloadIcon className="size-4" />
            )}
            {downloading ? "Generating..." : downloadLabel}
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
  link.download = `${resumeData.personal.fullName || "resume"}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function PublicResumeViewer({ resume, viewCount }: Props): React.JSX.Element {
  const tResume = useTranslations("resume");
  const [zoom, setZoom] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useLayoutEffect(() => {
    if (initialized.current) return;
    const el = contentRef.current;
    if (!el || el.clientWidth <= 0) return;
    setZoom(Math.max(Math.min((el.clientWidth - 32) / 794, 1.5), 0.5));
    initialized.current = true;
  }, []);

  const translations = useMemo(
    () => ({
      present: tResume("present"),
      phone: tResume("phone"),
      email: tResume("email"),
      image: tResume("image"),
      location: tResume("location"),
      website: tResume("website"),
    }),
    [tResume],
  );

  const resumeData = useMemo(
    () => hydrateResumeFromRecord({ id: resume.id, title: resume.title, isPublic: true, data: resume.data }),
    [resume],
  );

  const handleDownload = async (): Promise<void> => {
    setDownloading(true);
    try {
      await downloadPublicResumePdf(resumeData, translations);
    } catch {
      toastManager.add({ type: "error", title: "Failed to generate PDF" });
    } finally {
      setDownloading(false);
    }
  };

  const displayTitle = resumeData.personal.fullName
    ? `${resumeData.personal.fullName}${resumeData.personal.jobTitle ? ` - ${resumeData.personal.jobTitle}` : ""}`
    : resume.title;

  return (
    <div className="min-h-dvh flex flex-col bg-muted/30">
      <PublicViewerHeader
        title={displayTitle}
        viewCount={viewCount}
        zoom={zoom}
        downloading={downloading}
        downloadLabel={tResume("downloadPdf")}
        onZoomIn={() => { setZoom((p) => Math.min(p + 0.1, 2)); }}
        onZoomOut={() => { setZoom((p) => Math.max(p - 0.1, 0.3)); }}
        onDownload={() => { void handleDownload(); }}
      />
      <main className="flex-1 overflow-auto relative">
        <div ref={contentRef} className="absolute inset-0 flex justify-center">
          <div style={{ transform: `scale(${String(zoom)})`, transformOrigin: "top center" }}>
            <ResumePreview resume={resumeData} />
          </div>
        </div>
      </main>
      <footer className="border-t bg-background py-4 text-center">
        <p className="text-sm text-muted-foreground">
          {tResume("builtWith")}{" "}
          <Link href="/" className="hover:opacity-85 transition-opacity inline-flex items-baseline">
            <CivyWordmark mode="paper" className="text-sm dark:hidden" />
            <CivyWordmark mode="ink" className="text-sm hidden dark:inline-flex" />
          </Link>
        </p>
      </footer>
    </div>
  );
}
