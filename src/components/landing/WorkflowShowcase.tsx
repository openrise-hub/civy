"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Check, Copy, History } from "lucide-react";

type WorkflowStage = "style" | "blocks" | "export";

const TEMPLATE_CHOICES = [
  { id: "editorial", name: "Editorial", tone: "Serif heading, wide margins" },
  { id: "modern", name: "Modern", tone: "Clean two-column balance" },
  { id: "executive", name: "Executive", tone: "Centered leadership grid" },
] as const;

function StyleStagePanel({
  selectedTemplate,
  onSelect,
}: {
  selectedTemplate: string;
  onSelect: (id: string) => void;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {TEMPLATE_CHOICES.map((tpl) => {
        const active = selectedTemplate === tpl.id;
        return (
          <button
            key={tpl.id}
            type="button"
            onClick={() => {
              onSelect(tpl.id);
            }}
            className={`text-left rounded-xl p-3.5 border transition-colors ${
              active
                ? "bg-[#f6f2e9] text-[#142f32] border-[#d9f7be]"
                : "bg-[rgba(13,29,31,0.58)] text-[#f4f1ea] border-[rgba(244,241,234,0.16)] hover:border-[rgba(217,247,190,0.45)]"
            }`}
          >
            <div className="hidden sm:flex h-14 rounded-lg mb-2.5 p-2 flex-col justify-between bg-current/8">
              <div className="h-1.5 w-1/2 rounded-full bg-current opacity-65" />
              <div className="space-y-1">
                <div className="h-1 w-full rounded-full bg-current opacity-30" />
                <div className="h-1 w-4/5 rounded-full bg-current opacity-25" />
              </div>
            </div>
            <p className="text-sm font-semibold">{tpl.name}</p>
            <p className={`text-xs mt-0.5 ${active ? "text-[#3d5355]" : "text-[#d7d2c6]"}`}>
              {tpl.tone}
            </p>
          </button>
        );
      })}
    </div>
  );
}

function BlocksStagePanel({
  restored,
  onToggleRestore,
}: {
  restored: boolean;
  onToggleRestore: () => void;
}): React.JSX.Element {
  const headline = restored
    ? "Scaled design engineering team from 4 to 18 across Europe"
    : "Managed design engineering team across Europe";

  return (
    <div className="civy-paper-sheet space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#142f32]/15">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8a6f42]">
          {restored ? "Restored revision" : "Current draft"}
        </p>
        <button
          type="button"
          onClick={onToggleRestore}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#142f32] px-3 py-1.5 text-xs font-medium text-[#f4f1ea] transition-transform active:scale-95"
        >
          <History className="size-3.5 text-[#d9f7be]" aria-hidden="true" />
          <span>{restored ? "View original draft" : "Restore earlier version"}</span>
        </button>
      </div>
      <div>
        <p className="text-xs font-semibold text-[#142f32]">Experience Block</p>
        <p className="mt-1 text-sm leading-relaxed text-[#2a3c3e]">{headline}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 pt-1">
        {["Semantic HTML", "ATS Parsed", "Instant Autosave"].map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-[#142f32]/8 px-2.5 py-1 text-[11px] font-medium text-[#142f32]"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

function ExportStagePanel({
  selectedTemplate,
  copied,
  onCopy,
}: {
  selectedTemplate: string;
  copied: boolean;
  onCopy: () => void;
}): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <div className="civy-paper-sheet flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <p
          className="text-2xl text-[#142f32]"
          style={{ fontFamily: "var(--font-civy-display), Georgia, serif" }}
        >
          {t("howDemoReady")}
        </p>
        <p className="mt-1 text-xs text-[#4a5d5e]">
          {t("howDemoReadyDesc")} ({selectedTemplate})
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#142f32]/25 px-3.5 py-2 text-xs font-semibold text-[#142f32] hover:bg-[#142f32]/6 transition-colors"
        >
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          <span>{copied ? "Copied" : t("howDemoCopyLink")}</span>
        </button>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#142f32] px-4 py-2 text-xs font-semibold text-[#f4f1ea] hover:bg-[#1c3f43] transition-colors"
        >
          <span>{t("howDemoDownload")}</span>
          <ArrowUpRight className="size-3.5 text-[#d9f7be]" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export function WorkflowShowcase(): React.JSX.Element {
  const t = useTranslations("landing");
  const [stage, setStage] = useState<WorkflowStage>("style");
  const [selectedTemplate, setSelectedTemplate] = useState("editorial");
  const [restored, setRestored] = useState(false);
  const [copied, setCopied] = useState(false);

  const tabs: readonly { id: WorkflowStage; label: string; desc: string }[] = [
    { id: "style", label: t("howStep1Title"), desc: t("howStep1Desc") },
    { id: "blocks", label: t("howStep2Title"), desc: t("howStep2Desc") },
    { id: "export", label: t("howStep3Title"), desc: t("howStep3Desc") },
  ];

  const activeTab = tabs.find((item) => item.id === stage) ?? tabs[0];

  const handleCopy = (): void => {
    setCopied(true);
    if ("clipboard" in navigator) {
      void navigator.clipboard
        .writeText(`https://civy.live/p/clara-${selectedTemplate}`)
        .catch(() => undefined);
    }
    window.setTimeout(() => {
      setCopied(false);
    }, 2500);
  };

  return (
    <div className="civy-specimen-shell">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Resume workflow steps">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={stage === tab.id}
            className="civy-locale-chip"
            data-active={stage === tab.id}
            onClick={() => {
              setStage(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab ? <p className="text-sm text-[#d7d2c6] leading-relaxed">{activeTab.desc}</p> : null}

      {stage === "style" ? (
        <StyleStagePanel selectedTemplate={selectedTemplate} onSelect={setSelectedTemplate} />
      ) : null}
      {stage === "blocks" ? (
        <BlocksStagePanel
          restored={restored}
          onToggleRestore={() => {
            setRestored((prev) => !prev);
          }}
        />
      ) : null}
      {stage === "export" ? (
        <ExportStagePanel
          selectedTemplate={selectedTemplate}
          copied={copied}
          onCopy={handleCopy}
        />
      ) : null}
    </div>
  );
}
