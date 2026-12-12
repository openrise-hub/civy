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
import { PreviewHeader } from "./PreviewHeader";
import { PreviewSection } from "./PreviewSection";
import { paginateSections, type PaginationState } from "./paginate-sections";

interface ResumePreviewProps {
  resume: Resume;
  activeSectionId?: string | null;
  showGuides?: boolean;
  onSelectSection?: ((target: string) => void) | undefined;
  onPageCountChange?: ((count: number) => void) | undefined;
}

interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface PreviewPageProps {
  pageIndex: number;
  totalPages: number;
  pageSections: Section[];
  hasTallSection: boolean;
  resume: Resume;
  config: TemplateConfig;
  pageHeight: number;
  margins: PageMargins;
  basePageStyle: React.CSSProperties;
  noteStyle: React.CSSProperties;
  topNoteText: string;
  footerText: string;
  showTopNote: boolean;
  showFooter: boolean;
  showGuides: boolean;
  activeSectionId?: string | null | undefined;
  onSelectSection?: ((target: string) => void) | undefined;
}

function PreviewPage({
  pageIndex,
  pageSections,
  hasTallSection,
  resume,
  config,
  pageHeight,
  margins,
  basePageStyle,
  noteStyle,
  topNoteText,
  footerText,
  showTopNote,
  showFooter,
  showGuides,
  activeSectionId,
  onSelectSection,
}: PreviewPageProps): React.JSX.Element {
  return (
    <div
      style={{
        ...basePageStyle,
        ...(hasTallSection
          ? { minHeight: `${String(pageHeight)}px` }
          : { height: `${String(pageHeight)}px`, overflow: "hidden" }),
        paddingTop: `${String(margins.top)}px`,
        paddingBottom: `${String(margins.bottom)}px`,
        paddingLeft: `${String(margins.left)}px`,
        paddingRight: `${String(margins.right)}px`,
        position: "relative",
      }}
    >
      {showGuides ? (
        <div
          style={{
            position: "absolute",
            top: `${String(margins.top)}px`,
            left: `${String(margins.left)}px`,
            right: `${String(margins.right)}px`,
            bottom: `${String(margins.bottom)}px`,
            border: "1px dashed rgba(148, 163, 184, 0.5)",
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      ) : null}
      {pageIndex === 0 && showTopNote ? <div style={noteStyle}>{topNoteText}</div> : null}
      {pageIndex === 0 ? (
        <PreviewHeader
          personal={resume.personal}
          config={config}
          onSelect={onSelectSection ? () => { onSelectSection("personal"); } : undefined}
        />
      ) : null}

      {pageSections.map((section, idx) => (
        <PreviewSection
          key={section.id}
          section={section}
          config={config}
          isDimmed={Boolean(activeSectionId) && activeSectionId !== section.id}
          isFirstOnPage={idx === 0}
          onSelect={onSelectSection ? () => { onSelectSection(section.id); } : undefined}
        />
      ))}

      {showFooter ? (
        <div
          style={{
            position: "absolute",
            bottom: `${String(margins.bottom)}px`,
            left: `${String(margins.left)}px`,
            right: `${String(margins.right)}px`,
            textAlign: "center",
            fontSize: toCssFontSize(config.typography.fontSize.connections),
            color: config.colors.footer,
            fontFamily: config.typography.fontFamily.connections,
          }}
        >
          {footerText}
        </div>
      ) : null}
    </div>
  );
}

function MeasureContainer({
  measureRef,
  contentWidth,
  config,
  textAlign,
  resume,
  visibleSections,
  noteStyle,
  topNoteText,
}: {
  measureRef: React.RefObject<HTMLDivElement | null>;
  contentWidth: number;
  config: TemplateConfig;
  textAlign: React.CSSProperties["textAlign"];
  resume: Resume;
  visibleSections: Section[];
  noteStyle: React.CSSProperties;
  topNoteText: string;
}): React.JSX.Element {
  return (
    <div
      ref={measureRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        visibility: "hidden",
        pointerEvents: "none",
        width: `${String(contentWidth)}px`,
        fontFamily: config.typography.fontFamily.body,
        fontSize: toCssFontSize(config.typography.fontSize.body),
        lineHeight: parseCssLineSpacing(config.typography.lineSpacing),
        color: config.colors.body,
        textAlign,
      }}
    >
      {resume.metadata.showTopNote ? <div data-top-note style={noteStyle}>{topNoteText}</div> : null}
      <div data-header>
        <PreviewHeader personal={resume.personal} config={config} />
      </div>
      {visibleSections.map((section) => (
        <div key={section.id} data-section-id={section.id}>
          <PreviewSection section={section} config={config} />
        </div>
      ))}
    </div>
  );
}

function buildPreviewMetrics(config: TemplateConfig): {
  pageDims: { width: number; height: number };
  margins: PageMargins;
  contentHeight: number;
  contentWidth: number;
  textAlign: React.CSSProperties["textAlign"];
  basePageStyle: React.CSSProperties;
  noteStyle: React.CSSProperties;
} {
  const { colors, page, typography } = config;
  const pageDims = PAGE_DIMENSIONS[page.size];
  const margins: PageMargins = {
    top: parseDimensionToPoints(page.topMargin),
    bottom: parseDimensionToPoints(page.bottomMargin),
    left: parseDimensionToPoints(page.leftMargin),
    right: parseDimensionToPoints(page.rightMargin),
  };
  const textAlign: React.CSSProperties["textAlign"] =
    typography.alignment === "justified" ? "justify" : typography.alignment;
  return {
    pageDims,
    margins,
    contentHeight: pageDims.height - margins.top - margins.bottom,
    contentWidth: pageDims.width - margins.left - margins.right,
    textAlign,
    basePageStyle: {
      width: `${String(pageDims.width)}px`,
      margin: "16px auto 0 auto",
      backgroundColor: config.theme === "dark" ? "#0f172a" : "#ffffff",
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
      marginBottom: 12,
      fontFamily: typography.fontFamily.connections,
    },
  };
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
  const { pageDims, margins, contentHeight, contentWidth, textAlign, basePageStyle, noteStyle } =
    buildPreviewMetrics(config);
  const today = new Date().toLocaleDateString();
  const name = resume.personal.fullName;
  const topNoteText = formatTemplateString(config.templates.topNote, { NAME: name, CURRENT_DATE: today });
  const visibleSections = useMemo(() => resume.sections.filter((s) => s.visible), [resume.sections]);
  const [pagination, setPagination] = useState<PaginationState>(() => ({
    pages: [visibleSections],
    tallSectionIds: new Set<string>(),
  }));
  const measureRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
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
  }, [visibleSections, config, contentHeight, onPageCountChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
      <MeasureContainer
        measureRef={measureRef}
        contentWidth={contentWidth}
        config={config}
        textAlign={textAlign}
        resume={resume}
        visibleSections={visibleSections}
        noteStyle={noteStyle}
        topNoteText={topNoteText}
      />

      {pagination.pages.map((pageSections, pageIdx) => (
        <PreviewPage
          key={pageIdx}
          pageIndex={pageIdx}
          totalPages={pagination.pages.length}
          pageSections={pageSections}
          hasTallSection={pageSections.some((s) => pagination.tallSectionIds.has(s.id))}
          resume={resume}
          config={config}
          pageHeight={pageDims.height}
          margins={margins}
          basePageStyle={basePageStyle}
          noteStyle={noteStyle}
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
