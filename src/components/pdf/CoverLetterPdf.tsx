import type React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { CoverLetterData, Item, Resume } from "@/types/resume";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { parseDimensionToPoints } from "@/lib/templates/metrics";

interface CoverLetterPdfProps {
  resume: Resume;
  letter: CoverLetterData;
}

function getSafePdfFont(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("times") || lower.includes("georgia") || lower.includes("serif")) {
    return "Times-Roman";
  }
  if (lower.includes("courier") || lower.includes("mono")) {
    return "Courier";
  }
  return "Helvetica";
}

function formatPdfContact(item: Item): string {
  if (item.type === "link") return item.value.label || item.value.url;
  return typeof item.value === "string" ? item.value : "";
}

function PdfRecipientBlock({
  letter,
  accent,
}: {
  letter: CoverLetterData;
  accent: string;
}): React.JSX.Element | null {
  if (!letter.recipientName && !letter.companyName && !letter.roleTitle) return null;
  return (
    <View style={{ marginBottom: 16 }}>
      {letter.recipientName ? <Text>{letter.recipientName}</Text> : null}
      {letter.companyName ? <Text style={{ fontWeight: "bold", color: "#0B1215" }}>{letter.companyName}</Text> : null}
      {letter.roleTitle ? <Text style={{ color: accent }}>{letter.roleTitle}</Text> : null}
    </View>
  );
}

function PdfHeaderBlock({
  resume,
  accent,
}: {
  resume: Resume;
  accent: string;
}): React.JSX.Element {
  const contacts = resume.personal.details.filter((item) => item.visible).map(formatPdfContact).filter(Boolean);
  return (
    <View style={{ borderBottomWidth: 1.5, borderBottomColor: accent, paddingBottom: 12, marginBottom: 20 }}>
      <Text style={{ fontSize: 20, fontWeight: "bold", color: "#0B1215" }}>
        {resume.personal.fullName || resume.title}
      </Text>
      {resume.personal.jobTitle ? (
        <Text style={{ fontSize: 11, color: accent, marginTop: 3 }}>{resume.personal.jobTitle}</Text>
      ) : null}
      {contacts.length > 0 ? (
        <Text style={{ fontSize: 9, color: "#475569", marginTop: 6 }}>{contacts.join("  |  ")}</Text>
      ) : null}
    </View>
  );
}

export function CoverLetterPdf({ resume, letter }: CoverLetterPdfProps): React.JSX.Element {
  const config = resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig);
  const accent = config.colors.sectionTitles || "#059669";
  const fontFamily = getSafePdfFont(config.typography.fontFamily.body);
  const pageSize = config.page.size === "us-letter" ? "LETTER" : "A4";
  const marginH = Math.max(36, Math.min(64, parseDimensionToPoints(config.page.leftMargin)));
  const marginV = Math.max(36, Math.min(64, parseDimensionToPoints(config.page.topMargin)));
  const bodyBlocks = letter.body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  const styles = StyleSheet.create({
    page: {
      fontFamily,
      fontSize: 10.5,
      lineHeight: 1.55,
      color: "#1E293B",
      backgroundColor: "#FFFFFF",
      paddingHorizontal: marginH,
      paddingVertical: marginV,
    },
    date: { fontSize: 9.5, color: "#64748B", marginBottom: 14 },
    salutation: { marginBottom: 12 },
    paragraph: { marginBottom: 11 },
    signOff: { marginTop: 14 },
    signature: { fontWeight: "bold", color: "#0B1215", marginTop: 4 },
  });

  return (
    <Document>
      <Page size={pageSize} style={styles.page}>
        <PdfHeaderBlock resume={resume} accent={accent} />
        {letter.date ? <Text style={styles.date}>{letter.date}</Text> : null}
        <PdfRecipientBlock letter={letter} accent={accent} />
        <Text style={styles.salutation}>{letter.salutation || "Dear Hiring Team,"}</Text>
        {bodyBlocks.map((paragraph, idx) => (
          <Text key={idx} style={styles.paragraph}>{paragraph}</Text>
        ))}
        <Text style={styles.signOff}>{letter.signOff || "Sincerely,"}</Text>
        <Text style={styles.signature}>{resume.personal.fullName || ""}</Text>
      </Page>
    </Document>
  );
}
