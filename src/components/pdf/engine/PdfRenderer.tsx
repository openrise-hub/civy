import React from "react";
import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { Resume, SectionContent } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { formatTemplateString } from "@/lib/templates/metrics";
import { renderPdfItem, type PdfTranslations } from "./ItemRenderers";
import { buildPdfStyles, type PdfStyleSheet } from "./pdf-styles";
import "@/lib/fonts/register";

function renderSectionContent(
  content: SectionContent,
  styles: PdfStyleSheet,
  colors: TemplateConfig["colors"],
  translations: PdfTranslations,
): React.JSX.Element {
  const { layout, columns = 1, items } = content;
  const visibleItems = items.filter((item) => item.visible);

  if (layout === "grid") {
    return (
      <View style={styles.grid}>
        {visibleItems.map((item) => (
          <View
            key={item.id}
            style={{
              ...styles.gridItem,
              width: item.type === "tags" ? "100%" : `${100 / columns}%`,
            }}
          >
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

  return (
    <View>
      {visibleItems.map((item) => (
        <View key={item.id} style={styles.listItem}>
          {renderPdfItem(item, styles, colors, translations)}
        </View>
      ))}
    </View>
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
}): React.JSX.Element {
  const styles = buildPdfStyles(templateConfig);
  const { colors, templates: tmpl } = templateConfig;
  const pageKey = templateConfig.page.size === "us-letter" ? "LETTER" : "A4";
  const showFooter = resume.metadata.showFooter;
  const showTopNote = resume.metadata.showTopNote;
  const visibleContacts = resume.personal.details.filter((item) => item.visible);
  const visibleSections = resume.sections.filter((section) => section.visible);
  const today = new Date().toLocaleDateString();

  return (
    <Document>
      <Page size={pageKey} style={styles.page} wrap>
        {showTopNote && styles.topNote ? (
          <Text style={styles.topNote}>
            {formatTemplateString(tmpl.topNote, {
              NAME: resume.personal.fullName,
              CURRENT_DATE: today,
            })}
          </Text>
        ) : null}

        <View wrap={false}>
          <View style={styles.header}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{resume.personal.fullName}</Text>
            </View>
            {resume.personal.jobTitle ? (
              <View style={styles.headlineRow}>
                <Text style={styles.headline}>{resume.personal.jobTitle}</Text>
              </View>
            ) : null}
            <View style={styles.contactRow}>
              {visibleContacts.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <View style={styles.contactItem}>
                    {renderPdfItem(item, styles, colors, translations)}
                  </View>
                  {templateConfig.header.connections.separator &&
                  idx < visibleContacts.length - 1 ? (
                    <Text style={{ color: colors.connections, fontSize: styles.connectorFontSize }}>
                      {templateConfig.header.connections.separator}
                    </Text>
                  ) : null}
                </React.Fragment>
              ))}
            </View>
          </View>
        </View>

        {visibleSections.map((section) => (
          <View key={section.id} style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle} minPresenceAhead={40}>
              {section.title.toUpperCase()}
            </Text>
            <View style={styles.sectionContent}>
              {renderSectionContent(section.content, styles, colors, translations)}
            </View>
          </View>
        ))}

        {showFooter && styles.footer ? (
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
