import React from "react";
import { Text, View } from "@react-pdf/renderer";
import type { Item, Resume, Section } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import {
  getLayoutVariant,
  groupSectionItems,
  type GroupedEntryBlock,
} from "@/lib/templates/entry-layout";
import { parseDimensionToPoints } from "@/lib/templates/metrics";
import { renderPdfItem, type PdfTranslations } from "./ItemRenderers";
import type { PdfStyleSheet } from "./pdf-styles";

function renderGroupedPdfEntry(
  entry: GroupedEntryBlock,
  styles: PdfStyleSheet,
  colors: TemplateConfig["colors"],
  translations: PdfTranslations,
  timelineAccent?: string,
): React.JSX.Element {
  const inner = (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <View style={{ flex: 1 }}>
          {renderPdfItem(entry.heading, styles, colors, translations)}
        </View>
        {entry.dateRange ? (
          <View style={{ flexShrink: 0 }}>
            {renderPdfItem(entry.dateRange, styles, colors, translations)}
          </View>
        ) : null}
      </View>

      {entry.subHeading || entry.location ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <View style={{ flex: 1 }}>
            {entry.subHeading ? renderPdfItem(entry.subHeading, styles, colors, translations) : null}
          </View>
          {entry.location ? (
            <View style={{ flexShrink: 0 }}>
              {renderPdfItem(entry.location, styles, colors, translations)}
            </View>
          ) : null}
        </View>
      ) : null}

      {entry.body.length > 0 ? (
        <View style={{ gap: 2, marginTop: 2 }}>
          {entry.body.map((child) => (
            <View key={child.id}>{renderPdfItem(child, styles, colors, translations)}</View>
          ))}
        </View>
      ) : null}
    </View>
  );

  if (!timelineAccent) return inner;

  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <View style={{ width: 8, alignItems: "center", paddingTop: 4 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: timelineAccent }} />
        <View style={{ width: 1, flex: 1, backgroundColor: `${timelineAccent}55`, marginTop: 2 }} />
      </View>
      <View style={{ flex: 1 }}>{inner}</View>
    </View>
  );
}

export function renderPdfSectionBody(
  section: Section,
  styles: PdfStyleSheet,
  config: TemplateConfig,
  translations: PdfTranslations,
  inSidebar = false,
): React.JSX.Element {
  const { layout, columns = 1, items } = section.content;
  const visibleItems = items.filter((item) => item.visible);
  const { colors } = config;

  if (layout === "grid") {
    return (
      <View style={styles.grid}>
        {visibleItems.map((item) => (
          <View key={item.id} style={{ ...styles.gridItem, width: item.type === "tags" ? "100%" : `${100 / columns}%` }}>
            {renderPdfItem(item, styles, colors, translations)}
          </View>
        ))}
      </View>
    );
  }

  if (layout === "inline") {
    return (
      <View style={styles.inline}>
        {visibleItems.map((item) => (
          <View key={item.id}>{renderPdfItem(item, styles, colors, translations)}</View>
        ))}
      </View>
    );
  }

  const entryGap = Math.min(12, Math.max(6, parseDimensionToPoints(config.sections.spaceBetweenRegularEntries)));
  const timelineAccent =
    !inSidebar && getLayoutVariant(config) === "timeline"
      ? (config.layout?.accentBarColor ?? colors.sectionTitles)
      : undefined;
  const blocks = groupSectionItems(visibleItems);

  return (
    <View style={{ gap: entryGap }}>
      {blocks.map((block) =>
        block.kind === "entry" ? (
          <View key={block.id} wrap={false}>
            {renderGroupedPdfEntry(block, styles, colors, translations, timelineAccent)}
          </View>
        ) : (
          <View key={block.id}>{renderPdfItem(block.item, styles, colors, translations)}</View>
        ),
      )}
    </View>
  );
}

export function renderPdfSection(
  section: Section,
  styles: PdfStyleSheet,
  config: TemplateConfig,
  translations: PdfTranslations,
  inSidebar = false,
): React.JSX.Element {
  const variant = getLayoutVariant(config);
  if (variant === "swiss-grid" && !inSidebar) {
    const accent = config.layout?.accentBarColor ?? config.colors.sectionTitles;
    return (
      <View
        key={section.id}
        style={{
          flexDirection: "row",
          gap: 12,
          borderTopWidth: 0.75,
          borderTopColor: `${accent}45`,
          paddingTop: 8,
          marginBottom: 10,
        }}
      >
        <View style={{ width: "23%" }}>
          <Text
            style={{
              ...styles.sectionTitle,
              borderBottomWidth: 0,
              borderLeftWidth: 0,
              paddingLeft: 0,
              paddingVertical: 0,
              paddingBottom: 0,
              marginBottom: 0,
              letterSpacing: 0.8,
            }}
          >
            {section.title}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          {renderPdfSectionBody(section, styles, config, translations, false)}
        </View>
      </View>
    );
  }

  return (
    <View key={section.id} style={styles.section}>
      <Text style={styles.sectionTitle} minPresenceAhead={36}>
        {section.title.toUpperCase()}
      </Text>
      <View style={styles.sectionContent}>
        {renderPdfSectionBody(section, styles, config, translations, inSidebar)}
      </View>
    </View>
  );
}

function resolveContactAlign(
  stacked: boolean,
  alignRight: boolean,
): "center" | "flex-end" | "flex-start" {
  if (!stacked) return "center";
  return alignRight ? "flex-end" : "flex-start";
}

interface ContactListOptions {
  contacts: Item[];
  styles: PdfStyleSheet;
  config: TemplateConfig;
  translations: PdfTranslations;
  stacked: boolean;
  alignRight?: boolean;
}

function renderContactList({
  contacts,
  styles,
  config,
  translations,
  stacked,
  alignRight = false,
}: ContactListOptions): React.JSX.Element {
  const inlineJustify = config.header.alignment === "center" ? "center" : "flex-start";
  const inlineGap = Math.min(10, Math.max(4, parseDimensionToPoints(config.header.connections.spaceBetweenConnections)));
  return (
    <View
      style={{
        flexDirection: stacked ? "column" : "row",
        flexWrap: stacked ? "nowrap" : "wrap",
        alignItems: resolveContactAlign(stacked, alignRight),
        justifyContent: stacked ? "flex-start" : inlineJustify,
        gap: stacked ? 2 : inlineGap,
      }}
    >
      {contacts.map((item, idx) => (
        <React.Fragment key={item.id}>
          <View style={styles.contactItem}>
            {renderPdfItem(item, styles, config.colors, translations)}
          </View>
          {!stacked && config.header.connections.separator && idx < contacts.length - 1 ? (
            <Text style={{ color: config.colors.connections, fontSize: styles.connectorFontSize }}>
              {config.header.connections.separator}
            </Text>
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );
}

function renderBannerPdfHeader(
  resume: Resume,
  contacts: Item[],
  styles: PdfStyleSheet,
  config: TemplateConfig,
  translations: PdfTranslations,
): React.JSX.Element {
  const layout = config.layout;
  const bg = layout?.bannerBackground ?? "#0B1215";
  const fg = layout?.bannerTextColor ?? "#F7F6F2";
  const muted = layout?.bannerSubtextColor ?? "#CBD5E1";
  const accent = layout?.accentBarColor ?? config.colors.sectionTitles;
  const padX = Math.max(24, parseDimensionToPoints(config.page.leftMargin));
  const invertedConfig: TemplateConfig = {
    ...config,
    colors: { ...config.colors, body: fg, name: fg, headline: accent, connections: muted, links: fg },
  };
  return (
    <View
      wrap={false}
      style={{
        backgroundColor: bg,
        paddingTop: 22,
        paddingBottom: 18,
        paddingHorizontal: padX,
        borderBottomWidth: 3,
        borderBottomColor: accent,
        marginBottom: 14,
      }}
    >
      <Text style={{ ...styles.name, color: fg, marginBottom: 3 }}>{resume.personal.fullName}</Text>
      {resume.personal.jobTitle ? (
        <Text style={{ ...styles.headline, color: accent, marginBottom: 7 }}>
          {resume.personal.jobTitle}
        </Text>
      ) : null}
      {renderContactList({ contacts, styles, config: invertedConfig, translations, stacked: false })}
    </View>
  );
}

function renderSplitPdfHeader(
  resume: Resume,
  contacts: Item[],
  styles: PdfStyleSheet,
  config: TemplateConfig,
  translations: PdfTranslations,
): React.JSX.Element {
  return (
    <View
      wrap={false}
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 14,
        paddingBottom: 10,
        marginBottom: 12,
        borderBottomWidth: 1.5,
        borderBottomColor: config.colors.sectionTitles,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{resume.personal.fullName}</Text>
        {resume.personal.jobTitle ? (
          <Text style={{ ...styles.headline, marginTop: 2 }}>{resume.personal.jobTitle}</Text>
        ) : null}
      </View>
      <View style={{ maxWidth: "42%" }}>
        {renderContactList({ contacts, styles, config, translations, stacked: true, alignRight: true })}
      </View>
    </View>
  );
}

export function renderPdfHeader(
  resume: Resume,
  styles: PdfStyleSheet,
  config: TemplateConfig,
  translations: PdfTranslations,
): React.JSX.Element {
  const variant = getLayoutVariant(config);
  const contacts = resume.personal.details.filter((item) => item.visible);

  if (variant === "banner-header") {
    return renderBannerPdfHeader(resume, contacts, styles, config, translations);
  }
  if (variant === "two-column-header") {
    return renderSplitPdfHeader(resume, contacts, styles, config, translations);
  }

  return (
    <View wrap={false} style={styles.header}>
      <View style={styles.nameRow}>
        <Text style={styles.name}>{resume.personal.fullName}</Text>
      </View>
      {resume.personal.jobTitle ? (
        <View style={styles.headlineRow}>
          <Text style={styles.headline}>{resume.personal.jobTitle}</Text>
        </View>
      ) : null}
      {renderContactList({ contacts, styles, config, translations, stacked: false })}
    </View>
  );
}
