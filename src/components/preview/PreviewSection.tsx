"use client";

import type React from "react";
import type { Section } from "@/types/resume";
import type { SectionTitleType, TemplateConfig } from "@/types/template";
import { parseDimensionToPoints, toCssFontSize } from "@/lib/templates/metrics";
import { PreviewItem } from "./PreviewItem";

interface PreviewSectionProps {
  section: Section;
  config: TemplateConfig;
  isDimmed?: boolean;
  isFirstOnPage?: boolean;
  onSelect?: (() => void) | undefined;
}

const CENTERED_PARTIAL_TYPES = new Set<SectionTitleType>([
  "centered_with_partial_line",
  "centered_with_centered_partial_line",
]);

const CENTERED_TITLE_TYPES = new Set<SectionTitleType>([
  "centered_without_line",
  "centered_with_full_line",
]);

const LINELESS_TITLE_TYPES = new Set<SectionTitleType>([
  "without_line",
  "centered_without_line",
]);

function renderSectionTitle(
  type: SectionTitleType,
  title: string,
  config: TemplateConfig,
): React.JSX.Element {
  const { colors, typography, sectionTitles: st } = config;
  const upperTitle = title.toUpperCase();
  const baseTitleStyle: React.CSSProperties = {
    fontSize: toCssFontSize(typography.fontSize.sectionTitles),
    fontWeight: typography.bold.sectionTitles ? 600 : 400,
    fontFamily: typography.fontFamily.sectionTitles,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: colors.sectionTitles,
    margin: `0 0 ${st.spaceBelow} 0`,
  };
  const lineHeight = Number.parseFloat(st.lineThickness) || 1;

  if (CENTERED_PARTIAL_TYPES.has(type)) {
    return (
      <div style={{ textAlign: "center", margin: baseTitleStyle.margin }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, height: lineHeight, backgroundColor: colors.sectionTitles }} />
          <h2 style={{ ...baseTitleStyle, margin: 0, paddingBottom: 0, borderBottom: "none" }}>
            {upperTitle}
          </h2>
          <div style={{ flex: 1, height: lineHeight, backgroundColor: colors.sectionTitles }} />
        </div>
      </div>
    );
  }

  const hasLine = !LINELESS_TITLE_TYPES.has(type);
  const style: React.CSSProperties = {
    ...baseTitleStyle,
    ...(CENTERED_TITLE_TYPES.has(type) ? { textAlign: "center" } : {}),
    ...(hasLine
      ? { borderBottom: `${String(lineHeight)}px solid ${colors.sectionTitles}`, paddingBottom: 4 }
      : { paddingBottom: 0 }),
  };

  return <h2 style={style}>{upperTitle}</h2>;
}

function getLayoutStyle(
  layout: Section["content"]["layout"],
  columns: number,
  spacing: string,
): React.CSSProperties {
  switch (layout) {
    case "grid":
      return { display: "grid", gridTemplateColumns: `repeat(${String(columns)}, 1fr)`, gap: spacing };
    case "inline":
      return { display: "flex", flexWrap: "wrap", gap: spacing };
    case "list":
      return { display: "flex", flexDirection: "column", gap: spacing };
  }
}

const INTERACTIVE_SECTION_CLASS =
  "cursor-pointer rounded-sm outline outline-1 outline-transparent transition-[opacity,outline-color,background-color] hover:outline-emerald-600/45 hover:bg-emerald-600/[0.03]";

function resolveSectionSpacing(layout: Section["content"]["layout"], config: TemplateConfig): string {
  return layout === "grid" || layout === "inline"
    ? config.sections.spaceBetweenTextBasedEntries
    : config.entries.spaceBetweenColumns;
}

export function PreviewSection({
  section,
  config,
  isDimmed = false,
  isFirstOnPage = false,
  onSelect,
}: PreviewSectionProps): React.JSX.Element | null {
  if (!section.visible) return null;

  const { layout, columns = 1, items } = section.content;
  const spacing = resolveSectionSpacing(layout, config);

  return (
    <section
      onClick={onSelect}
      className={onSelect ? INTERACTIVE_SECTION_CLASS : undefined}
      style={{
        paddingBottom: parseDimensionToPoints(config.sectionTitles.spaceAbove) + 4,
        opacity: isDimmed ? 0.35 : 1,
        transition: "opacity 0.2s ease",
        breakInside: config.sections.allowPageBreak ? "auto" : "avoid",
      }}
    >
      <div style={{ marginTop: isFirstOnPage ? 0 : config.sectionTitles.spaceAbove }}>
        {renderSectionTitle(config.sectionTitles.type, section.title, config)}
      </div>

      <div style={getLayoutStyle(layout, columns, spacing)}>
        {items.map((item) => (
          <div
            key={item.id}
            style={layout === "grid" && item.type === "tags" ? { gridColumn: "1 / -1" } : undefined}
          >
            <PreviewItem item={item} config={config} />
          </div>
        ))}
      </div>
    </section>
  );
}
