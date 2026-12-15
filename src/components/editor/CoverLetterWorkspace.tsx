"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { pdf } from "@react-pdf/renderer";
import { DownloadIcon, FileTextIcon, PenLineIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastManager } from "@/components/ui/toast";
import { CoverLetterPdf } from "@/components/pdf/CoverLetterPdf";
import { CoverLetterPreviewSheet } from "@/components/editor/CoverLetterPreview";
import { useResumeStore } from "@/stores/useResumeStore";
import { serializeResumeToText } from "@/lib/resumes/serialize";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { downloadBlobFile, generateCoverLetterDocxBlob } from "@/lib/resumes/docx-export";
import type { CoverLetterData, Resume } from "@/types/resume";

function createDefaultCoverLetter(
  resume: Resume,
  locale: string,
  salutation: string,
  signOff: string,
): CoverLetterData {
  return {
    recipientName: "",
    companyName: "",
    roleTitle: resume.personal.jobTitle ?? "",
    date: new Date().toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }),
    salutation,
    body: "",
    signOff,
  };
}

function CoverLetterRecipientFields({
  letter,
  onChange,
}: {
  letter: CoverLetterData;
  onChange: (patch: Partial<CoverLetterData>) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.coverLetter");

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="cl-company" className="text-xs">{t("company")}</Label>
        <Input id="cl-company" value={letter.companyName} onChange={(e) => { onChange({ companyName: e.target.value }); }} placeholder={t("companyPlaceholder")} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="cl-role" className="text-xs">{t("targetRole")}</Label>
        <Input id="cl-role" value={letter.roleTitle} onChange={(e) => { onChange({ roleTitle: e.target.value }); }} placeholder={t("targetRolePlaceholder")} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="cl-recipient" className="text-xs">{t("recipient")}</Label>
        <Input id="cl-recipient" value={letter.recipientName} onChange={(e) => { onChange({ recipientName: e.target.value }); }} placeholder={t("recipientPlaceholder")} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="cl-date" className="text-xs">{t("date")}</Label>
        <Input id="cl-date" value={letter.date} onChange={(e) => { onChange({ date: e.target.value }); }} />
      </div>
    </div>
  );
}

function CoverLetterForm({
  letter,
  jobDescription,
  drafting,
  sandboxMode,
  onChange,
  onJobDescriptionChange,
  onDraftAi,
}: {
  letter: CoverLetterData;
  jobDescription: string;
  drafting: boolean;
  sandboxMode: boolean;
  onChange: (patch: Partial<CoverLetterData>) => void;
  onJobDescriptionChange: (val: string) => void;
  onDraftAi: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.coverLetter");

  return (
    <div className="h-full overflow-y-auto border-e border-border bg-background p-4 sm:p-6 space-y-5">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold tracking-tight">{t("heading")}</h2>
        <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
      </div>
      <CoverLetterRecipientFields letter={letter} onChange={onChange} />
      <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="cl-jd" className="text-xs font-semibold">{t("draftHeading")}</Label>
          <Button type="button" size="xs" disabled={drafting || sandboxMode} onClick={onDraftAi} title={sandboxMode ? t("draftSignInTitle") : t("draftTitle")}>
            {drafting ? <ThinkingOrb state="working" size={20} aria-label={t("draftingAria")} /> : <PenLineIcon className="size-3.5" />}
            <span>{drafting ? t("drafting") : t("draftLetter")}</span>
          </Button>
        </div>
        <textarea
          id="cl-jd"
          rows={3}
          value={jobDescription}
          onChange={(e) => { onJobDescriptionChange(e.target.value); }}
          placeholder={t("jobDescPlaceholder")}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 resize-none"
        />
      </div>
      <div className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="cl-salutation" className="text-xs">{t("salutation")}</Label>
          <Input id="cl-salutation" value={letter.salutation} onChange={(e) => { onChange({ salutation: e.target.value }); }} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cl-body" className="text-xs">{t("body")}</Label>
          <textarea
            id="cl-body"
            rows={10}
            value={letter.body}
            onChange={(e) => { onChange({ body: e.target.value }); }}
            placeholder={t("bodyPlaceholder")}
            className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="cl-signoff" className="text-xs">{t("signOff")}</Label>
          <Input id="cl-signoff" value={letter.signOff} onChange={(e) => { onChange({ signOff: e.target.value }); }} />
        </div>
      </div>
    </div>
  );
}

async function requestAiCoverLetter(
  resume: Resume,
  letter: CoverLetterData,
  jobDescription: string,
  locale: string,
  fallbackError: string,
): Promise<{ salutation?: string; body?: string; signOff?: string; error?: string }> {
  const res = await fetch("/api/ai/cover-letter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      resumeText: serializeResumeToText(resume),
      companyName: letter.companyName,
      roleTitle: letter.roleTitle,
      recipientName: letter.recipientName,
      jobDescription,
      locale,
    }),
  });
  const body = (await res.json()) as { salutation?: string; body?: string; signOff?: string; error?: string };
  if (!res.ok) return { error: body.error ?? fallbackError };
  return body;
}

export function CoverLetterWorkspace({
  sandboxMode = false,
}: {
  sandboxMode?: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.coverLetter");
  const resume = useResumeStore((s) => s.resume);
  const updateCoverLetter = useResumeStore((s) => s.updateCoverLetter);
  const locale = useLocale();
  const [jobDescription, setJobDescription] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);

  const defaultSalutation = t("defaultSalutation");
  const defaultSignOff = t("defaultSignOff");
  const letter = useMemo(
    () => resume.coverLetter ?? createDefaultCoverLetter(resume, locale, defaultSalutation, defaultSignOff),
    [resume, locale, defaultSalutation, defaultSignOff],
  );
  const baseFilename = sanitizePdfFilename(resume.personal.fullName, resume.title).replace(/\.pdf$/i, "_Cover_Letter");

  const handleDraftAi = async (): Promise<void> => {
    setDrafting(true);
    try {
      const body = await requestAiCoverLetter(resume, letter, jobDescription, locale, t("draftFailed"));
      if (!body.body) {
        toastManager.add({ type: "error", title: body.error ?? t("draftFailed") });
        return;
      }
      updateCoverLetter({ salutation: body.salutation ?? letter.salutation, body: body.body, signOff: body.signOff ?? letter.signOff });
      toastManager.add({ type: "success", title: t("draftSuccess") });
    } catch {
      toastManager.add({ type: "error", title: t("draftFailed") });
    } finally {
      setDrafting(false);
    }
  };

  const handleExport = async (kind: "pdf" | "docx"): Promise<void> => {
    setExporting(kind);
    try {
      const blob = kind === "pdf"
        ? await pdf(<CoverLetterPdf resume={resume} letter={letter} />).toBlob()
        : await generateCoverLetterDocxBlob(resume, letter);
      downloadBlobFile(blob, `${baseFilename}.${kind}`);
    } catch {
      toastManager.add({ type: "error", title: t("exportFailed", { format: kind.toUpperCase() }) });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden lg:grid-cols-[minmax(340px,42%)_1fr]">
      <CoverLetterForm
        letter={letter}
        jobDescription={jobDescription}
        drafting={drafting}
        sandboxMode={sandboxMode}
        onChange={updateCoverLetter}
        onJobDescriptionChange={setJobDescription}
        onDraftAi={() => { void handleDraftAi(); }}
      />
      <div className="relative flex flex-col overflow-hidden bg-[var(--civy-desk)]">
        <div className="flex items-center justify-between border-b border-border bg-card/85 px-4 py-2 backdrop-blur-md">
          <span className="text-xs font-medium text-muted-foreground">{t("livePreview")}</span>
          <div className="flex items-center gap-1.5">
            <Button type="button" size="xs" variant="outline" disabled={exporting !== null} onClick={() => { void handleExport("docx"); }}>
              <FileTextIcon className="size-3.5" />
              <span>{exporting === "docx" ? t("exporting") : t("wordDocx")}</span>
            </Button>
            <Button type="button" size="xs" disabled={exporting !== null} onClick={() => { void handleExport("pdf"); }}>
              <DownloadIcon className="size-3.5" />
              <span>{exporting === "pdf" ? t("generating") : t("downloadPdf")}</span>
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <CoverLetterPreviewSheet resume={resume} letter={letter} />
        </div>
      </div>
    </div>
  );
}
