"use client";

import type React from "react";
import type { Resume, Section } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { getLayoutVariant, partitionSidebarSections } from "@/lib/templates/entry-layout";
import { PreviewHeader, SidebarIdentityHeader } from "./PreviewHeader";
import { PreviewSection } from "./PreviewSection";

export interface PreviewPageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

function buildSidebarConfig(config: TemplateConfig): TemplateConfig {
  const layout = config.layout;
  const text = layout?.sidebarTextColor ?? config.colors.body;
  const muted = layout?.sidebarMutedColor ?? config.colors.connections;
  const accent = layout?.accentBarColor ?? config.colors.sectionTitles;
  return {
    ...config,
    colors: {
      ...config.colors,
      body: text,
      name: text,
      headline: accent,
      connections: muted,
      sectionTitles: accent,
      links: text,
    },
  };
}

function SidebarColumn({
  resume,
  config,
  sidebarCfg,
  sections,
  margins,
  isLeft,
  activeSectionId,
  onSelectSection,
}: {
  resume: Resume;
  config: TemplateConfig;
  sidebarCfg: TemplateConfig;
  sections: Section[];
  margins: PreviewPageMargins;
  isLeft: boolean;
  activeSectionId?: string | null | undefined;
  onSelectSection?: ((target: string) => void) | undefined;
}): React.JSX.Element {
  const sidebarBg = config.layout?.sidebarBackground ?? "#F3F6F4";
  const selectPersonal = onSelectSection ? () => { onSelectSection("personal"); } : undefined;

  return (
    <div
      style={{
        backgroundColor: sidebarBg,
        color: sidebarCfg.colors.body,
        padding: `${String(Math.max(22, margins.top))}px 18px ${String(Math.max(22, margins.bottom))}px 18px`,
        borderRight: isLeft ? "1px solid rgba(15,23,42,0.08)" : undefined,
        borderLeft: !isLeft ? "1px solid rgba(15,23,42,0.1)" : undefined,
        boxSizing: "border-box",
      }}
    >
      {isLeft ? (
        <SidebarIdentityHeader personal={resume.personal} config={config} onSelect={selectPersonal} />
      ) : null}
      {sections.map((section, idx) => (
        <PreviewSection
          key={section.id}
          section={section}
          config={sidebarCfg}
          inSidebar
          isDimmed={Boolean(activeSectionId) && activeSectionId !== section.id}
          isFirstOnPage={idx === 0}
          onSelect={onSelectSection ? () => { onSelectSection(section.id); } : undefined}
        />
      ))}
    </div>
  );
}

function MainColumn({
  resume,
  config,
  sections,
  margins,
  isLeft,
  activeSectionId,
  onSelectSection,
}: {
  resume: Resume;
  config: TemplateConfig;
  sections: Section[];
  margins: PreviewPageMargins;
  isLeft: boolean;
  activeSectionId?: string | null | undefined;
  onSelectSection?: ((target: string) => void) | undefined;
}): React.JSX.Element {
  const selectPersonal = onSelectSection ? () => { onSelectSection("personal"); } : undefined;
  const pad = `${String(Math.max(22, margins.top))}px ${String(Math.max(22, margins.right))}px ${String(Math.max(22, margins.bottom))}px ${String(Math.max(22, margins.left))}px`;

  return (
    <div style={{ padding: pad, boxSizing: "border-box", minWidth: 0 }}>
      {!isLeft ? (
        <PreviewHeader personal={resume.personal} config={config} onSelect={selectPersonal} />
      ) : null}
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
    </div>
  );
}

export function SidebarResumePage({
  resume,
  config,
  pageDims,
  margins,
  basePageStyle,
  visibleSections,
  activeSectionId,
  onSelectSection,
}: {
  resume: Resume;
  config: TemplateConfig;
  pageDims: { width: number; height: number };
  margins: PreviewPageMargins;
  basePageStyle: React.CSSProperties;
  visibleSections: Section[];
  activeSectionId?: string | null | undefined;
  onSelectSection?: ((target: string) => void) | undefined;
}): React.JSX.Element {
  const { sidebar, main } = partitionSidebarSections(visibleSections);
  const sidebarWidth = config.layout?.sidebarWidth ?? "33%";
  const sidebarCfg = buildSidebarConfig(config);
  const isLeft = getLayoutVariant(config) === "sidebar-left";

  const sidebarEl = (
    <SidebarColumn
      resume={resume}
      config={config}
      sidebarCfg={sidebarCfg}
      sections={sidebar}
      margins={margins}
      isLeft={isLeft}
      activeSectionId={activeSectionId}
      onSelectSection={onSelectSection}
    />
  );

  const mainEl = (
    <MainColumn
      resume={resume}
      config={config}
      sections={main}
      margins={margins}
      isLeft={isLeft}
      activeSectionId={activeSectionId}
      onSelectSection={onSelectSection}
    />
  );

  return (
    <div
      style={{
        ...basePageStyle,
        minHeight: `${String(pageDims.height)}px`,
        display: "grid",
        gridTemplateColumns: isLeft ? `${sidebarWidth} minmax(0, 1fr)` : `minmax(0, 1fr) ${sidebarWidth}`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {isLeft ? sidebarEl : mainEl}
      {isLeft ? mainEl : sidebarEl}
    </div>
  );
}
