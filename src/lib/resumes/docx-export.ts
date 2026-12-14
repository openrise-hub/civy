import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TextRun,
  type IRunOptions,
  type ParagraphChild,
} from "docx";
import type {
  CoverLetterData,
  Item,
  LinkItem,
  RatingItem,
  Resume,
  Section,
  StringItem,
  TagsItem,
} from "@/types/resume";
import { parseInlineTokens } from "@/lib/inline-format";
import { formatDateRange } from "@/lib/resume-helpers";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { getSafeHref } from "@/lib/url-safety";

function makeRun(options: IRunOptions): TextRun {
  return new TextRun(options);
}

function normalizeHex(color: string | undefined, fallback: string): string {
  const cleaned = (color ?? "").replace(/^#/, "").trim();
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}

function buildInlineRuns(text: string, linkColor: string, font: string, size = 20): ParagraphChild[] {
  return parseInlineTokens(text).map((token) => {
    switch (token.kind) {
      case "bold":
        return makeRun({ text: token.text, bold: true, font, size });
      case "italic":
        return makeRun({ text: token.text, italics: true, font, size });
      case "link":
        return new ExternalHyperlink({
          link: token.href,
          children: [makeRun({ text: token.label, style: "Hyperlink", color: linkColor, font, size })],
        });
      case "text":
        return makeRun({ text: token.text, font, size });
    }
  });
}

function buildContactRun(item: Item, font: string, linkColor: string): ParagraphChild | null {
  if (item.type === "link") {
    const safe = getSafeHref(item.value.url);
    const label = item.value.label || item.value.url;
    if (!safe) return makeRun({ text: label, font, size: 18 });
    return new ExternalHyperlink({
      link: safe,
      children: [makeRun({ text: label, color: linkColor, underline: {}, font, size: 18 })],
    });
  }
  if (typeof item.value === "string") {
    return makeRun({ text: item.value, color: "475569", font, size: 18 });
  }
  return null;
}

function buildContactRuns(details: Item[], font: string, linkColor: string): ParagraphChild[] {
  const children: ParagraphChild[] = [];
  for (const item of details) {
    if (!item.visible) continue;
    const child = buildContactRun(item, font, linkColor);
    if (!child) continue;
    if (children.length > 0) {
      children.push(makeRun({ text: "  |  ", color: "64748B", font, size: 18 }));
    }
    children.push(child);
  }
  return children;
}

function buildDescriptionParagraphs(text: string, font: string, linkColor: string): Paragraph[] {
  const lines = text.split("\n").filter((line) => line.trim().length > 0);
  return lines.map((line) => {
    const bulletMatch = /^[-•]\s+(.*)/.exec(line);
    if (bulletMatch?.[1] !== undefined) {
      return new Paragraph({
        bullet: { level: 0 },
        spacing: { after: 60 },
        children: buildInlineRuns(bulletMatch[1], linkColor, font, 20),
      });
    }
    return new Paragraph({
      spacing: { after: 80 },
      children: buildInlineRuns(line, linkColor, font, 20),
    });
  });
}

function buildTagsParagraph(item: TagsItem, font: string): Paragraph {
  return new Paragraph({
    spacing: { after: 60 },
    children: [
      ...(item.value.name ? [makeRun({ text: `${item.value.name}: `, bold: true, font, size: 20 })] : []),
      makeRun({ text: item.value.items.join(", "), font, size: 20, color: "334155" }),
    ],
  });
}

function buildLinkParagraph(item: LinkItem, font: string, linkColor: string): Paragraph[] {
  const safe = getSafeHref(item.value.url);
  if (!safe) return [];
  return [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new ExternalHyperlink({
          link: safe,
          children: [
            makeRun({ text: item.value.label || item.value.url, color: linkColor, underline: {}, font, size: 19 }),
          ],
        }),
      ],
    }),
  ];
}

function buildRatingParagraph(item: RatingItem, font: string): Paragraph {
  return new Paragraph({
    spacing: { after: 40 },
    children: [
      makeRun({ text: `${item.value.label}: `, bold: true, font, size: 20 }),
      makeRun({ text: `${String(item.value.score)}/${String(item.value.max)}`, font, size: 20 }),
    ],
  });
}

const STRING_ITEM_TYPES = new Set<string>(["heading", "sub-heading", "description", "location", "phone", "email"]);

function isStringItem(item: Item): item is StringItem {
  return STRING_ITEM_TYPES.has(item.type);
}

function buildStringItemParagraphs(
  item: StringItem,
  font: string,
  accent: string,
  linkColor: string,
): Paragraph[] {
  if (item.type === "description") {
    return buildDescriptionParagraphs(item.value, font, linkColor);
  }
  if (item.type === "heading") {
    return [new Paragraph({ spacing: { before: 120, after: 40 }, children: [makeRun({ text: item.value, bold: true, font, size: 22, color: "0F172A" })] })];
  }
  if (item.type === "sub-heading") {
    return [new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: item.value, italics: true, font, size: 20, color: accent })] })];
  }
  return [new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: item.value, font, size: 19, color: "475569" })] })];
}

function buildItemParagraphs(item: Item, font: string, accent: string, linkColor: string): Paragraph[] {
  if (!item.visible) return [];
  if (isStringItem(item)) {
    return buildStringItemParagraphs(item, font, accent, linkColor);
  }
  switch (item.type) {
    case "date-range":
      return [new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: formatDateRange(item.value, () => "Present"), italics: true, font, size: 18, color: "64748B" })] })];
    case "tags":
      return [buildTagsParagraph(item, font)];
    case "link":
      return buildLinkParagraph(item, font, linkColor);
    case "rating":
      return [buildRatingParagraph(item, font)];
    case "separator":
    case "image":
      return [];
  }
}

function buildSectionParagraphs(section: Section, font: string, accent: string, linkColor: string): Paragraph[] {
  const header = new Paragraph({
    spacing: { before: 220, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 4 } },
    children: [makeRun({ text: section.title.toUpperCase(), bold: true, font, size: 22, color: accent })],
  });
  const body = section.content.items.flatMap((item) => buildItemParagraphs(item, font, accent, linkColor));
  return [header, ...body];
}

export async function generateResumeDocxBlob(resume: Resume): Promise<Blob> {
  const config = resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig);
  const font = config.typography.fontFamily.body || "Calibri";
  const accent = normalizeHex(config.colors.sectionTitles, "059669");
  const linkColor = normalizeHex(config.colors.links, "059669");

  const headerParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [makeRun({ text: resume.personal.fullName || resume.title || "Resume", bold: true, font, size: 36, color: "0B1215" })],
    }),
  ];

  if (resume.personal.jobTitle) {
    headerParagraphs.push(new Paragraph({ spacing: { after: 80 }, children: [makeRun({ text: resume.personal.jobTitle, font, size: 24, color: accent })] }));
  }

  const contactRuns = buildContactRuns(resume.personal.details, font, linkColor);
  if (contactRuns.length > 0) {
    headerParagraphs.push(new Paragraph({ spacing: { after: 140 }, children: contactRuns }));
  }

  const sectionParagraphs = resume.sections
    .filter((s) => s.visible)
    .flatMap((section) => buildSectionParagraphs(section, font, accent, linkColor));

  return Packer.toBlob(new Document({ sections: [{ children: [...headerParagraphs, ...sectionParagraphs] }] }));
}

function buildCoverLetterHeaderParagraphs(
  resume: Resume,
  letter: CoverLetterData,
  font: string,
  accent: string,
  linkColor: string,
): Paragraph[] {
  const out: Paragraph[] = [
    new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: resume.personal.fullName || resume.title, bold: true, font, size: 32 })] }),
  ];
  const contactRuns = buildContactRuns(resume.personal.details, font, linkColor);
  if (contactRuns.length > 0) out.push(new Paragraph({ spacing: { after: 200 }, children: contactRuns }));
  if (letter.date) out.push(new Paragraph({ spacing: { after: 120 }, children: [makeRun({ text: letter.date, font, size: 20, color: "64748B" })] }));

  if (letter.recipientName) out.push(new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: letter.recipientName, font, size: 20, color: "0F172A" })] }));
  if (letter.companyName) out.push(new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: letter.companyName, bold: true, font, size: 20, color: "0F172A" })] }));
  if (letter.roleTitle) out.push(new Paragraph({ spacing: { after: 40 }, children: [makeRun({ text: letter.roleTitle, font, size: 20, color: accent })] }));
  return out;
}

export async function generateCoverLetterDocxBlob(
  resume: Resume,
  letter: CoverLetterData,
): Promise<Blob> {
  const config = resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig);
  const font = config.typography.fontFamily.body || "Calibri";
  const accent = normalizeHex(config.colors.sectionTitles, "059669");
  const linkColor = normalizeHex(config.colors.links, "059669");

  const paragraphs = buildCoverLetterHeaderParagraphs(resume, letter, font, accent, linkColor);
  paragraphs.push(new Paragraph({ spacing: { before: 160, after: 120 }, children: [makeRun({ text: letter.salutation || "Dear Hiring Team,", font, size: 21 })] }));

  for (const block of letter.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)) {
    paragraphs.push(new Paragraph({ spacing: { after: 140 }, children: buildInlineRuns(block, linkColor, font, 21) }));
  }

  paragraphs.push(new Paragraph({ spacing: { before: 120, after: 60 }, children: [makeRun({ text: letter.signOff || "Sincerely,", font, size: 21 })] }));
  paragraphs.push(new Paragraph({ children: [makeRun({ text: resume.personal.fullName || "", bold: true, font, size: 21 })] }));

  return Packer.toBlob(new Document({ sections: [{ children: paragraphs }] }));
}

export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
