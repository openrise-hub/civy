"use client";

import type React from "react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Resume, Section } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import {
  formatTemplateString,
  PAGE_DIMENSIONS,
  parseCssLineSpacing,
  parseDimensionToPoints,
  toCssFontSize,
} from "@/lib/templates/metrics";
import { getLayoutVariant, isSidebarLayout } from "@/lib/templates/entry-layout";
import { paginateSections, type PaginationState } from "./paginate-sections";
import { PreviewMeasureBox, PreviewPage } from "./PreviewPage";
import { SidebarResumePage, type PreviewPageMargins } from "./SidebarResumePage";

interface ResumePreviewProps {
  resume: Resume;
  activeSectionId?: string | null;
  showGuides?: boolean;
  onSelectSection?: ((target: string) => void) | undefined;
  onPageCountChange?: ((count: number) => void) | undefined;
}

function buildPreviewMetrics(config: TemplateConfig): {
  pageDims: { width: number; height: number };
  margins: PreviewPageMargins;
  contentHeight: number;
  contentWidth: number;
  textAlign: React.CSSProperties["textAlign"];
  basePageStyle: React.CSSProperties;
  noteStyle: React.CSSProperties;
} {
  const { colors, page, typography } = config;
  const pageDims = PAGE_DIMENSIONS[page.size];
  const margins: PreviewPageMargins = {
    top: parseDimensionToPoints(page.topMargin),
    bottom: parseDimensionToPoints(page.bottomMargin),
    left: parseDimensionToPoints(page.leftMargin),
    right: parseDimensionToPoints(page.rightMargin),
  };
  const textAlign: React.CSSProperties["textAlign"] =
    typography.alignment === "justified" ? "justify" : typography.alignment;
  const bg = config.layout?.pageBackground ?? (config.theme === "dark" ? "#0B1215" : "#ffffff");
  return {
    pageDims,
    margins,
    contentHeight: pageDims.height - margins.top - margins.bottom,
    contentWidth: pageDims.width - margins.left - margins.right,
    textAlign,
    basePageStyle: {
      width: `${String(pageDims.width)}px`,
      margin: "16px auto 0 auto",
      backgroundColor: bg,
      boxShadow: "0 2px 12px rgba(0, 0, 0, 0.1)",
      fontFamily: typography.fontFamily.body,
      fontSize: toCssFontSize(typography.fontSize.body),
      lineHeight: parseCssLineSpacing(typography.lineSpacing),
      color: colors.body,
      boxSizing: "border-box",
      textAlign,
    },
    noteStyle: {
      fontSize: toCssFontSize(typography.fontSize.connections),
      color: colors.topNote,
      marginBottom: 8,
      fontFamily: typography.fontFamily.connections,
    },
  };
}

function usePreviewPagination(
  measureRef: React.RefObject<HTMLDivElement | null>,
  visibleSections: Section[],
  config: TemplateConfig,
  contentHeight: number,
  onPageCountChange?: (count: number) => void,
): PaginationState {
  const variant = getLayoutVariant(config);
  const [pagination, setPagination] = useState<PaginationState>(() => ({
    pages: [visibleSections],
    tallSectionIds: new Set<string>(),
  }));

  useLayoutEffect(() => {
    if (isSidebarLayout(variant)) {
      onPageCountChange?.(1);
      return;
    }
    const container = measureRef.current;
    if (!container) return;
    const heights = Array.from(container.querySelectorAll<HTMLElement>("[data-section-id]")).map(
      (el) => el.offsetHeight,
    );
    const headerHeight =
      (container.querySelector<HTMLElement>("[data-header]")?.offsetHeight ?? 0) +
      (container.querySelector<HTMLElement>("[data-top-note]")?.offsetHeight ?? 0);
    const nextPagination = paginateSections(visibleSections, heights, headerHeight, contentHeight);
    setPagination(nextPagination);
    onPageCountChange?.(nextPagination.pages.length);
  }, [measureRef, visibleSections, config, contentHeight, onPageCountChange, variant]);

  return pagination;
}

export function ResumePreview({
  resume,
  activeSectionId,
  showGuides = false,
  onSelectSection,
  onPageCountChange,
}: ResumePreviewProps): React.JSX.Element {
  const config = useMemo(
    () => resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig),
    [resume.metadata.template, resume.metadata.templateConfig],
  );
  const metrics = buildPreviewMetrics(config);
  const visibleSections = useMemo(() => resume.sections.filter((s) => s.visible), [resume.sections]);
  const measureRef = useRef<HTMLDivElement>(null);
  const pagination = usePreviewPagination(
    measureRef,
    visibleSections,
    config,
    metrics.contentHeight,
    onPageCountChange,
  );

  if (isSidebarLayout(getLayoutVariant(config))) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
        <SidebarResumePage
          resume={resume}
          config={config}
          pageDims={metrics.pageDims}
          margins={metrics.margins}
          basePageStyle={metrics.basePageStyle}
          visibleSections={visibleSections}
          activeSectionId={activeSectionId}
          onSelectSection={onSelectSection}
        />
      </div>
    );
  }

  const today = new Date().toLocaleDateString();
  const name = resume.personal.fullName;
  const topNoteText = formatTemplateString(config.templates.topNote, { NAME: name, CURRENT_DATE: today });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
      <PreviewMeasureBox
        measureRef={measureRef}
        contentWidth={metrics.contentWidth}
        config={config}
        textAlign={metrics.textAlign}
        resume={resume}
        noteStyle={metrics.noteStyle}
        topNoteText={topNoteText}
        visibleSections={visibleSections}
      />

      {pagination.pages.map((pageSections, pageIdx) => (
        <PreviewPage
          key={pageIdx}
          pageIndex={pageIdx}
          pageSections={pageSections}
          hasTallSection={pageSections.some((s) => pagination.tallSectionIds.has(s.id))}
          resume={resume}
          config={config}
          pageHeight={metrics.pageDims.height}
          margins={metrics.margins}
          basePageStyle={metrics.basePageStyle}
          noteStyle={metrics.noteStyle}
          topNoteText={topNoteText}
          footerText={formatTemplateString(config.templates.footer, {
            NAME: name,
            PAGE_NUMBER: String(pageIdx + 1),
            TOTAL_PAGES: String(pagination.pages.length),
            CURRENT_DATE: today,
          })}
          showTopNote={resume.metadata.showTopNote}
          showFooter={resume.metadata.showFooter}
          showGuides={showGuides}
          activeSectionId={activeSectionId}
          onSelectSection={onSelectSection}
        />
      ))}
    </div>
  );
}
