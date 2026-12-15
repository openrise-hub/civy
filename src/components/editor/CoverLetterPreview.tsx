"use client";

import type * as React from "react";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import type { CoverLetterData, Item, Resume } from "@/types/resume";

function formatContactDetail(item: Item): string {
  if (item.type === "link") return item.value.label || item.value.url;
  return typeof item.value === "string" ? item.value : "";
}

function RecipientHeaderBlock({
  letter,
  accent,
}: {
  letter: CoverLetterData;
  accent: string;
}): React.JSX.Element | null {
  if (!letter.recipientName && !letter.companyName && !letter.roleTitle) return null;
  return (
    <div className="mb-6 space-y-0.5 text-sm">
      {letter.recipientName ? <p>{letter.recipientName}</p> : null}
      {letter.companyName ? <p className="font-semibold text-[#0B1215]">{letter.companyName}</p> : null}
      {letter.roleTitle ? <p style={{ color: accent }}>{letter.roleTitle}</p> : null}
    </div>
  );
}

function CoverLetterBodyBlock({
  paragraphs,
  emptyText,
}: {
  paragraphs: string[];
  emptyText: string;
}): React.JSX.Element {
  if (paragraphs.length === 0) {
    return (
      <p className="text-sm italic text-slate-400">
        {emptyText}
      </p>
    );
  }
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      {paragraphs.map((p, idx) => <p key={idx}>{p}</p>)}
    </div>
  );
}

export function CoverLetterPreviewSheet({
  resume,
  letter,
}: {
  resume: Resume;
  letter: CoverLetterData;
}): React.JSX.Element {
  const t = useTranslations("editor.coverLetter");
  const config = useMemo(
    () => resolveTemplateConfig(resume.metadata.template || "modern", resume.metadata.templateConfig),
    [resume.metadata.template, resume.metadata.templateConfig],
  );
  const accent = config.colors.sectionTitles || "#059669";
  const contacts = resume.personal.details.filter((item) => item.visible).map(formatContactDetail).filter(Boolean);
  const paragraphs = letter.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const displayName = resume.personal.fullName || resume.title || t("yourNameFallback");

  return (
    <div className="mx-auto w-full max-w-[740px] rounded-sm bg-white p-10 text-[#1E293B] civy-paper-shadow sm:p-14" style={{ fontFamily: config.typography.fontFamily.body }}>
      <div className="mb-7 border-b-2 pb-4" style={{ borderColor: accent }}>
        <h2 className="text-2xl font-bold tracking-tight text-[#0B1215]">{displayName}</h2>
        {resume.personal.jobTitle ? <p className="mt-0.5 text-sm font-medium" style={{ color: accent }}>{resume.personal.jobTitle}</p> : null}
        {contacts.length > 0 ? <p className="mt-2 text-xs text-slate-500">{contacts.join("  |  ")}</p> : null}
      </div>
      {letter.date ? <p className="mb-5 text-xs text-slate-500">{letter.date}</p> : null}
      <RecipientHeaderBlock letter={letter} accent={accent} />
      <p className="mb-4 text-sm">{letter.salutation || t("defaultSalutation")}</p>
      <CoverLetterBodyBlock paragraphs={paragraphs} emptyText={t("previewEmpty")} />
      <div className="mt-8 space-y-1 text-sm">
        <p>{letter.signOff || t("defaultSignOff")}</p>
        <p className="font-semibold text-[#0B1215]">{displayName}</p>
      </div>
    </div>
  );
}
