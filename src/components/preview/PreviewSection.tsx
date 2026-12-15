"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import type { Section } from "@/types/resume";
import type { SectionTitleStyle, SectionTitleType, TemplateConfig } from "@/types/template";
import { parseDimensionToPoints, toCssFontSize } from "@/lib/templates/metrics";
import {
  getLayoutVariant,
  groupSectionItems,
  type GroupedEntryBlock,
} from "@/lib/templates/entry-layout";
import { PreviewItem } from "./PreviewItem";
import { getInteractiveElementProps } from "./PreviewHeaderVariants";

interface PreviewSectionProps {
  section: Section;
  config: TemplateConfig;
  isDimmed?: boolean;
  isFirstOnPage?: boolean;
  inSidebar?: boolean;
  onSelect?: (() => void) | undefined;
}

const INTERACTIVE_SECTION_CLASS =
  "cursor-pointer rounded-sm outline outline-1 outline-transparent transition-[opacity,outline-color,background-color] hover:outline-emerald-600/45 hover:bg-emerald-600/[0.03] focus-visible:outline-emerald-600 focus-visible:bg-emerald-600/[0.04]";

function resolveTitleStyleKind(config: TemplateConfig, type: SectionTitleType): SectionTitleStyle {
  if (config.layout?.sectionTitleStyle) return config.layout.sectionTitleStyle;
  if (type === "without_line" || type === "centered_without_line") return "plain";
  if (type === "centered_with_partial_line" || type === "centered_with_centered_partial_line") {
    return "side-lines";
  }
  return "underline";
}

function buildHeadingBaseStyle(config: TemplateConfig, inSidebar: boolean, accent: string): React.CSSProperties {
  const { typography, sectionTitles: st } = config;
  const centered =
    !inSidebar &&
    (st.type === "centered_with_full_line" || st.type === "centered_without_line");
  return {
    fontSize: inSidebar ? "9.5px" : toCssFontSize(typography.fontSize.sectionTitles),
    fontWeight: typography.bold.sectionTitles ? 700 : 500,
    fontFamily: typography.fontFamily.sectionTitles,
    textTransform: "uppercase",
    letterSpacing: "0.09em",
    color: accent,
    margin: "0 0 6px 0",
    lineHeight: 1.2,
    textAlign: centered ? "center" : "left",
  };
}

function renderHeadingVariant(
  styleKind: SectionTitleStyle,
  title: string,
  base: React.CSSProperties,
  accent: string,
  lineWeight: number,
): React.JSX.Element {
  switch (styleKind) {
    case "side-lines":
      return (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
          <div style={{ flex: 1, height: lineWeight, backgroundColor: accent, opacity: 0.6 }} />
          <h2 style={{ ...base, margin: 0 }}>{title}</h2>
          <div style={{ flex: 1, height: lineWeight, backgroundColor: accent, opacity: 0.6 }} />
        </div>
      );
    case "left-bar":
      return <h2 style={{ ...base, borderLeft: `3px solid ${accent}`, paddingLeft: 7 }}>{title}</h2>;
    case "band":
      return <h2 style={{ ...base, backgroundColor: `${accent}14`, padding: "4px 8px", borderRadius: 2 }}>{title}</h2>;
    case "pill":
      return (
        <div style={{ marginBottom: 7 }}>
          <h2
            style={{
              ...base,
              display: "inline-block",
              margin: 0,
              padding: "2px 8px",
              borderRadius: 3,
              backgroundColor: accent,
              color: "#ffffff",
              fontSize: "9px",
            }}
          >
            {title}
          </h2>
        </div>
      );
    case "double-rule":
      return <h2 style={{ ...base, borderBottom: `3px double ${accent}`, paddingBottom: 3 }}>{title}</h2>;
    case "plain":
      return <h2 style={base}>{title}</h2>;
    case "underline":
      return <h2 style={{ ...base, borderBottom: `${String(lineWeight)}px solid ${accent}`, paddingBottom: 3 }}>{title}</h2>;
  }
}

function SectionHeading({
  title,
  config,
  inSidebar = false,
}: {
  title: string;
  config: TemplateConfig;
  inSidebar?: boolean;
}): React.JSX.Element {
  const { colors, sectionTitles: st } = config;
  const styleKind = inSidebar ? "underline" : resolveTitleStyleKind(config, st.type);
  const accent = inSidebar ? (config.layout?.accentBarColor ?? colors.sectionTitles) : colors.sectionTitles;
  const lineWeight = Math.max(0.75, Math.min(2.5, Number.parseFloat(st.lineThickness) || 1));
  const base = buildHeadingBaseStyle(config, inSidebar, accent);
  return renderHeadingVariant(styleKind, title, base, accent, lineWeight);
}

function GroupedEntryView({
  entry,
  config,
  timelineMode,
}: {
  entry: GroupedEntryBlock;
  config: TemplateConfig;
  timelineMode: boolean;
}): React.JSX.Element {
  const accent = config.layout?.accentBarColor ?? config.colors.sectionTitles;

  const inner = (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <PreviewItem item={entry.heading} config={config} />
        </div>
        {entry.dateRange ? (
          <div style={{ flexShrink: 0, whiteSpace: "nowrap" }}>
            <PreviewItem item={entry.dateRange} config={config} />
          </div>
        ) : null}
      </div>

      {entry.subHeading || entry.location ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            {entry.subHeading ? <PreviewItem item={entry.subHeading} config={config} /> : null}
          </div>
          {entry.location ? (
            <div style={{ flexShrink: 0, whiteSpace: "nowrap" }}>
              <PreviewItem item={entry.location} config={config} />
            </div>
          ) : null}
        </div>
      ) : null}

      {entry.body.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 2 }}>
          {entry.body.map((child) => (
            <PreviewItem key={child.id} item={child} config={config} />
          ))}
        </div>
      ) : null}
    </div>
  );

  if (!timelineMode) return inner;

  return (
    <div style={{ position: "relative", paddingLeft: 14 }}>
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          top: 5,
          width: 7,
          height: 7,
          borderRadius: "9999px",
          backgroundColor: accent,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 3,
          top: 14,
          bottom: -8,
          width: 1,
          backgroundColor: `${accent}40`,
        }}
      />
      {inner}
    </div>
  );
}

function SectionItemsBody({
  section,
  config,
  timelineMode,
}: {
  section: Section;
  config: TemplateConfig;
  timelineMode: boolean;
}): React.JSX.Element {
  const { layout, columns = 1, items } = section.content;
  const visible = items.filter((item) => item.visible);

  if (layout === "grid") {
    return (
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${String(columns)}, 1fr)`, gap: 6 }}>
        {visible.map((item) => (
          <div key={item.id} style={item.type === "tags" ? { gridColumn: "1 / -1" } : undefined}>
            <PreviewItem item={item} config={config} />
          </div>
        ))}
      </div>
    );
  }

  if (layout === "inline") {
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {visible.map((item) => (
          <PreviewItem key={item.id} item={item} config={config} />
        ))}
      </div>
    );
  }

  const entryGap = Math.min(14, Math.max(6, parseDimensionToPoints(config.sections.spaceBetweenRegularEntries)));
  const blocks = groupSectionItems(visible);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: `${String(entryGap)}px` }}>
      {blocks.map((block) =>
        block.kind === "entry" ? (
          <GroupedEntryView key={block.id} entry={block} config={config} timelineMode={timelineMode} />
        ) : (
          <PreviewItem key={block.id} item={block.item} config={config} />
        ),
      )}
    </div>
  );
}

interface RenderedSectionProps {
  section: Section;
  config: TemplateConfig;
  sectionGap: number;
  isDimmed: boolean;
  editLabel: string;
  onSelect?: (() => void) | undefined;
}

function SwissGridSection({
  section,
  config,
  sectionGap,
  isDimmed,
  isFirstOnPage,
  editLabel,
  onSelect,
}: RenderedSectionProps & { isFirstOnPage: boolean }): React.JSX.Element {
  const railWidth = config.layout?.railLabelWidth ?? "126px";
  const ruleColor = config.layout?.accentBarColor ?? config.colors.sectionTitles;

  return (
    <section
      {...getInteractiveElementProps(onSelect, editLabel)}
      className={onSelect ? INTERACTIVE_SECTION_CLASS : undefined}
      style={{
        display: "grid",
        gridTemplateColumns: `${railWidth} minmax(0, 1fr)`,
        gap: 14,
        paddingTop: isFirstOnPage ? 8 : 10,
        marginBottom: sectionGap,
        borderTop: `1px solid ${ruleColor}35`,
        opacity: isDimmed ? 0.35 : 1,
        transition: "opacity 0.2s ease",
      }}
    >
      <h2
        style={{
          fontSize: toCssFontSize(config.typography.fontSize.sectionTitles),
          fontWeight: 700,
          fontFamily: config.typography.fontFamily.sectionTitles,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: config.colors.sectionTitles,
          margin: 0,
          lineHeight: 1.3,
        }}
      >
        {section.title}
      </h2>
      <div style={{ minWidth: 0 }}>
        <SectionItemsBody section={section} config={config} timelineMode={false} />
      </div>
    </section>
  );
}

function StandardSection({
  section,
  config,
  sectionGap,
  isDimmed,
  inSidebar,
  timelineMode,
  editLabel,
  onSelect,
}: RenderedSectionProps & { inSidebar: boolean; timelineMode: boolean }): React.JSX.Element {
  return (
    <section
      {...getInteractiveElementProps(onSelect, editLabel)}
      className={onSelect ? INTERACTIVE_SECTION_CLASS : undefined}
      style={{
        marginBottom: sectionGap,
        opacity: isDimmed ? 0.35 : 1,
        transition: "opacity 0.2s ease",
        breakInside: config.sections.allowPageBreak ? "auto" : "avoid",
      }}
    >
      <SectionHeading title={section.title} config={config} inSidebar={inSidebar} />
      <SectionItemsBody section={section} config={config} timelineMode={timelineMode} />
    </section>
  );
}

export function PreviewSection({
  section,
  config,
  isDimmed = false,
  isFirstOnPage = false,
  inSidebar = false,
  onSelect,
}: PreviewSectionProps): React.JSX.Element | null {
  const tResume = useTranslations("resume");
  if (!section.visible) return null;

  const variant = getLayoutVariant(config);
  const sectionGap = Math.min(16, Math.max(8, parseDimensionToPoints(config.sectionTitles.spaceAbove)));
  const editLabel = tResume("editSection", { title: section.title || tResume("sectionFallback") });

  if (variant === "swiss-grid" && !inSidebar) {
    return (
      <SwissGridSection
        section={section}
        config={config}
        sectionGap={sectionGap}
        isDimmed={isDimmed}
        isFirstOnPage={isFirstOnPage}
        editLabel={editLabel}
        onSelect={onSelect}
      />
    );
  }

  return (
    <StandardSection
      section={section}
      config={config}
      sectionGap={sectionGap}
      isDimmed={isDimmed}
      inSidebar={inSidebar}
      timelineMode={variant === "timeline" && !inSidebar}
      editLabel={editLabel}
      onSelect={onSelect}
    />
  );
}
