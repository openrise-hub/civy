import type React from "react";
import { Document, Page, Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { Resume } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { formatTemplateString, parseDimensionToPoints } from "@/lib/templates/metrics";
import {
  getLayoutVariant,
  isSidebarLayout,
  partitionSidebarSections,
} from "@/lib/templates/entry-layout";
import { renderPdfItem, type PdfTranslations } from "./ItemRenderers";
import { buildPdfStyles } from "./pdf-styles";
import { renderPdfHeader, renderPdfSection } from "./pdf-layouts";
import "@/lib/fonts/register";

function buildPdfSidebarConfig(config: TemplateConfig): TemplateConfig {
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

function SidebarPdfIdentity({
  resume,
  sidebarStyles,
  sidebarCfg,
  translations,
}: {
  resume: Resume;
  sidebarStyles: ReturnType<typeof buildPdfStyles>;
  sidebarCfg: TemplateConfig;
  translations: PdfTranslations;
}): React.JSX.Element {
  const contacts = resume.personal.details.filter((item) => item.visible);
  return (
    <View
      style={{
        marginBottom: 14,
        paddingBottom: 10,
        borderBottomWidth: 0.75,
        borderBottomColor: `${sidebarCfg.colors.connections}44`,
      }}
    >
      <Text style={sidebarStyles.name}>{resume.personal.fullName}</Text>
      {resume.personal.jobTitle ? (
        <Text style={{ ...sidebarStyles.headline, marginTop: 3, marginBottom: 8 }}>
          {resume.personal.jobTitle}
        </Text>
      ) : null}
      <View style={{ gap: 3 }}>
        {contacts.map((item) => (
          <View key={item.id}>{renderPdfItem(item, sidebarStyles, sidebarCfg.colors, translations)}</View>
        ))}
      </View>
    </View>
  );
}

function SidebarPdfPage({
  resume,
  config,
  translations,
}: {
  resume: Resume;
  config: TemplateConfig;
  translations: PdfTranslations;
}): React.JSX.Element {
  const isLeft = getLayoutVariant(config) === "sidebar-left";
  const pageKey = config.page.size === "us-letter" ? "LETTER" : "A4";
  const styles = buildPdfStyles(config);
  const sidebarCfg = buildPdfSidebarConfig(config);
  const sidebarStyles = buildPdfStyles(sidebarCfg);
  const { sidebar, main } = partitionSidebarSections(resume.sections.filter((s) => s.visible));
  const sidebarWidth = config.layout?.sidebarWidth ?? "33%";
  const sidebarBg = config.layout?.sidebarBackground ?? "#F3F6F4";
  const padY = Math.max(22, parseDimensionToPoints(config.page.topMargin));
  const padX = Math.max(20, parseDimensionToPoints(config.page.leftMargin));

  const sidebarCol = (
    <View style={{ width: sidebarWidth, backgroundColor: sidebarBg, paddingHorizontal: 16, paddingVertical: padY }}>
      {isLeft ? (
        <SidebarPdfIdentity
          resume={resume}
          sidebarStyles={sidebarStyles}
          sidebarCfg={sidebarCfg}
          translations={translations}
        />
      ) : null}
      {sidebar.map((section) => renderPdfSection(section, sidebarStyles, sidebarCfg, translations, true))}
    </View>
  );

  const mainCol = (
    <View style={{ flex: 1, paddingHorizontal: padX, paddingVertical: padY }}>
      {!isLeft ? renderPdfHeader(resume, styles, config, translations) : null}
      {main.map((section) => renderPdfSection(section, styles, config, translations, false))}
    </View>
  );

  return (
    <Page size={pageKey} style={{ ...styles.page, padding: 0, flexDirection: "row" }} wrap>
      {isLeft ? sidebarCol : mainCol}
      {isLeft ? mainCol : sidebarCol}
    </Page>
  );
}

export function PdfRenderer({
  resume,
  templateConfig,
  translations,
}: {
  resume: Resume;
  templateConfig: TemplateConfig;
  translations: PdfTranslations;
}): React.ReactElement<DocumentProps> {
  const variant = getLayoutVariant(templateConfig);
  if (isSidebarLayout(variant)) {
    return (
      <Document>
        <SidebarPdfPage resume={resume} config={templateConfig} translations={translations} />
      </Document>
    );
  }

  const styles = buildPdfStyles(templateConfig);
  const { templates: tmpl } = templateConfig;
  const pageKey = templateConfig.page.size === "us-letter" ? "LETTER" : "A4";
  const isBanner = variant === "banner-header";
  const padX = parseDimensionToPoints(templateConfig.page.leftMargin);
  const padBottom = parseDimensionToPoints(templateConfig.page.bottomMargin);
  const visibleSections = resume.sections.filter((section) => section.visible);
  const today = new Date().toLocaleDateString();

  return (
    <Document>
      <Page size={pageKey} style={isBanner ? { ...styles.page, padding: 0 } : styles.page} wrap>
        {!isBanner && resume.metadata.showTopNote && styles.topNote ? (
          <Text style={styles.topNote}>
            {formatTemplateString(tmpl.topNote, { NAME: resume.personal.fullName, CURRENT_DATE: today })}
          </Text>
        ) : null}

        {renderPdfHeader(resume, styles, templateConfig, translations)}

        <View style={isBanner ? { paddingHorizontal: padX, paddingBottom: padBottom } : {}}>
          {visibleSections.map((section) => renderPdfSection(section, styles, templateConfig, translations, false))}
        </View>

        {resume.metadata.showFooter && styles.footer ? (
          <Text
            style={styles.footer}
            fixed
            render={({ pageNumber, totalPages }) =>
              formatTemplateString(tmpl.footer, {
                NAME: resume.personal.fullName,
                PAGE_NUMBER: String(pageNumber),
                TOTAL_PAGES: String(totalPages),
                CURRENT_DATE: today,
              })
            }
          />
        ) : null}
      </Page>
    </Document>
  );
}
