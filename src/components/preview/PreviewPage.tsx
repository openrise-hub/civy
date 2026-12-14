"use client";

import type React from "react";
import type { Resume, Section } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { parseCssLineSpacing, toCssFontSize } from "@/lib/templates/metrics";
import { getLayoutVariant } from "@/lib/templates/entry-layout";
import { PreviewHeader } from "./PreviewHeader";
import { PreviewSection } from "./PreviewSection";
import type { PreviewPageMargins } from "./SidebarResumePage";

export interface PreviewPageProps {
  pageIndex: number;
  pageSections: Section[];
  hasTallSection: boolean;
  resume: Resume;
  config: TemplateConfig;
  pageHeight: number;
  margins: PreviewPageMargins;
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

function MarginGuides({ margins }: { margins: PreviewPageMargins }): React.JSX.Element {
  return (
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
  );
}

function PageFooter({
  margins,
  config,
  footerText,
}: {
  margins: PreviewPageMargins;
  config: TemplateConfig;
  footerText: string;
}): React.JSX.Element {
  return (
    <div
      style={{
        position: "absolute",
        bottom: `${String(Math.max(12, margins.bottom / 2))}px`,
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
  );
}

function buildPageContainerStyle(
  basePageStyle: React.CSSProperties,
  pageHeight: number,
  margins: PreviewPageMargins,
  hasTallSection: boolean,
  isBannerPage: boolean,
): React.CSSProperties {
  const heightStyle: React.CSSProperties = hasTallSection
    ? { minHeight: `${String(pageHeight)}px` }
    : { height: `${String(pageHeight)}px`, overflow: "hidden" };
  const paddingStyle: React.CSSProperties = isBannerPage
    ? { padding: 0 }
    : {
        paddingTop: `${String(margins.top)}px`,
        paddingBottom: `${String(margins.bottom)}px`,
        paddingLeft: `${String(margins.left)}px`,
        paddingRight: `${String(margins.right)}px`,
      };
  return { ...basePageStyle, ...heightStyle, ...paddingStyle, position: "relative" };
}

function PageSectionList({
  sections,
  config,
  activeSectionId,
  onSelectSection,
}: {
  sections: Section[];
  config: TemplateConfig;
  activeSectionId?: string | null | undefined;
  onSelectSection?: ((target: string) => void) | undefined;
}): React.JSX.Element {
  return (
    <>
      {sections.map((section, idx) => (
        <PreviewSection
          key={section.id}
          section={section}
          config={config}
          isDimmed={Boolean(activeSectionId) && activeSectionId !== section.id}
          isFirstOnPage={idx === 0}
          onSelect={onSelectSection ? () => { onSelectSection(section.id); } : undefined}
        />
      ))}
    </>
  );
}

function buildBannerBodyPadding(
  isBannerPage: boolean,
  margins: PreviewPageMargins,
): React.CSSProperties | undefined {
  if (!isBannerPage) return undefined;
  return {
    paddingTop: 18,
    paddingBottom: `${String(margins.bottom)}px`,
    paddingLeft: `${String(margins.left)}px`,
    paddingRight: `${String(margins.right)}px`,
  };
}

function StandardPageHeader({
  show,
  showTopNote,
  noteStyle,
  topNoteText,
  resume,
  config,
  onSelectPersonal,
}: {
  show: boolean;
  showTopNote: boolean;
  noteStyle: React.CSSProperties;
  topNoteText: string;
  resume: Resume;
  config: TemplateConfig;
  onSelectPersonal?: (() => void) | undefined;
}): React.JSX.Element | null {
  if (!show) return null;
  return (
    <>
      {showTopNote ? <div style={noteStyle}>{topNoteText}</div> : null}
      <PreviewHeader personal={resume.personal} config={config} onSelect={onSelectPersonal} />
    </>
  );
}

export function PreviewPage(props: PreviewPageProps): React.JSX.Element {
  const { pageIndex, pageSections, resume, config, margins, noteStyle, topNoteText } = props;
  const isBannerPage = pageIndex === 0 && getLayoutVariant(config) === "banner-header";
  const selectPersonal = props.onSelectSection ? () => { props.onSelectSection?.("personal"); } : undefined;
  const containerStyle = buildPageContainerStyle(
    props.basePageStyle,
    props.pageHeight,
    margins,
    props.hasTallSection,
    isBannerPage,
  );

  return (
    <div style={containerStyle}>
      {props.showGuides ? <MarginGuides margins={margins} /> : null}
      {isBannerPage ? <PreviewHeader personal={resume.personal} config={config} onSelect={selectPersonal} /> : null}

      <div style={buildBannerBodyPadding(isBannerPage, margins)}>
        <StandardPageHeader
          show={pageIndex === 0 && !isBannerPage}
          showTopNote={props.showTopNote}
          noteStyle={noteStyle}
          topNoteText={topNoteText}
          resume={resume}
          config={config}
          onSelectPersonal={selectPersonal}
        />
        <PageSectionList
          sections={pageSections}
          config={config}
          activeSectionId={props.activeSectionId}
          onSelectSection={props.onSelectSection}
        />
      </div>

      {props.showFooter ? <PageFooter margins={margins} config={config} footerText={props.footerText} /> : null}
    </div>
  );
}

export function PreviewMeasureBox({
  measureRef,
  contentWidth,
  config,
  textAlign,
  resume,
  noteStyle,
  topNoteText,
  visibleSections,
}: {
  measureRef: React.RefObject<HTMLDivElement | null>;
  contentWidth: number;
  config: TemplateConfig;
  textAlign: React.CSSProperties["textAlign"];
  resume: Resume;
  noteStyle: React.CSSProperties;
  topNoteText: string;
  visibleSections: Section[];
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
