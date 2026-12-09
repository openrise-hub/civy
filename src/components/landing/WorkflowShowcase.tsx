"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Check, Copy, History, Pause, Play, ShieldCheck } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { buildShowcaseResume, SHOWCASE_DEFAULTS } from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";

type WorkflowStage = "style" | "blocks" | "export";

const STAGE_ORDER: readonly WorkflowStage[] = ["style", "blocks", "export"];

const REAL_TEMPLATE_CARDS = [
  { id: "modern", name: "Modern", note: "Clean editorial hierarchy" },
  { id: "executive", name: "Executive", note: "Centered leadership grid" },
  { id: "dark", name: "Dark", note: "High-contrast nocturnal" },
] as const;

const ATS_KEYWORDS = ["Design Systems", "TypeScript", "Leadership", "ATS Semantic"] as const;

function isStaticPreviewEnv(): boolean {
  if (typeof window === "undefined") return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get("screenshot") === "1" || params.get("reducedMotion") === "1") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function RealTemplateGrid({
  selectedTemplate,
  onSelect,
}: {
  selectedTemplate: string;
  onSelect: (id: string) => void;
}): React.JSX.Element {
  const resumes = useMemo(
    () =>
      REAL_TEMPLATE_CARDS.map((card) => ({
        card,
        resume: buildShowcaseResume({
          fullName: SHOWCASE_DEFAULTS.fullName,
          jobTitle: SHOWCASE_DEFAULTS.jobTitle,
          experienceBullet: SHOWCASE_DEFAULTS.polishedBullet,
          template: card.id,
          reversedSections: false,
        }),
      })),
    [],
  );

  return (
    <div className="grid grid-cols-3 gap-3">
      {resumes.map(({ card, resume }) => {
        const active = selectedTemplate === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              onSelect(card.id);
            }}
            className="civy-real-tpl-card"
            data-active={active}
          >
            <div className="civy-real-tpl-thumb">
              <ScaledRealResume resume={resume} cropRatio={0.62} />
            </div>
            <div className="pt-2 text-left">
              <p className="text-xs sm:text-sm font-semibold text-[#f4f1ea]">{card.name}</p>
              <p className="hidden sm:block text-[11px] text-[#d7d2c6]">{card.note}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function AtsAndHistoryPanel({
  restored,
  onToggleRestore,
}: {
  restored: boolean;
  onToggleRestore: () => void;
}): React.JSX.Element {
  const score = restored ? 96 : 74;
  const bullet = restored ? SHOWCASE_DEFAULTS.polishedBullet : SHOWCASE_DEFAULTS.plainBullet;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[0.88fr_1.12fr] gap-3">
      <div className="rounded-xl border border-[rgba(244,241,234,0.14)] bg-[rgba(10,24,26,0.72)] p-4 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#d7d2c6]">
            ATS Analysis
          </span>
          <ShieldCheck className="size-4 text-[#d9f7be]" aria-hidden="true" />
        </div>
        <div className="flex items-baseline gap-2 tabular-nums">
          <span
            className="text-4xl text-[#d9f7be]"
            style={{ fontFamily: "var(--font-civy-display), Georgia, serif" }}
          >
            {score}%
          </span>
          <span className="text-xs text-[#d7d2c6]">
            {restored ? "Interview-ready match" : "Missing impact metrics"}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATS_KEYWORDS.map((kw, idx) => {
            const matched = restored || idx < 2;
            return (
              <span
                key={kw}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  matched
                    ? "bg-[rgba(217,247,190,0.18)] text-[#d9f7be]"
                    : "bg-[rgba(244,241,234,0.08)] text-[#d7d2c6]"
                }`}
              >
                {matched ? <Check className="size-2.5" aria-hidden="true" /> : null}
                <span>{kw}</span>
              </span>
            );
          })}
        </div>
      </div>

      <div className="civy-paper-sheet flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#142f32]/15">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6f42]">
            {restored ? "Revision 14:22 (Active)" : "Draft 11:05"}
          </span>
          <button
            type="button"
            onClick={onToggleRestore}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#142f32] px-3 py-1.5 text-xs font-medium text-[#f4f1ea] transition-transform active:scale-95"
          >
            <History className="size-3.5 text-[#d9f7be]" aria-hidden="true" />
            <span>{restored ? "View earlier draft" : "Restore AI revision"}</span>
          </button>
        </div>
        <div>
          <p className="text-xs font-semibold text-[#142f32]">Experience Block</p>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#2a3c3e]">{bullet}</p>
        </div>
      </div>
    </div>
  );
}

function ExportStudioPanel({
  selectedTemplate,
  copied,
  onCopy,
}: {
  selectedTemplate: string;
  copied: boolean;
  onCopy: () => void;
}): React.JSX.Element {
  const t = useTranslations("landing");
  const resume = useMemo(
    () =>
      buildShowcaseResume({
        fullName: SHOWCASE_DEFAULTS.fullName,
        jobTitle: SHOWCASE_DEFAULTS.jobTitle,
        experienceBullet: SHOWCASE_DEFAULTS.polishedBullet,
        template: selectedTemplate,
        reversedSections: false,
      }),
    [selectedTemplate],
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[135px_1fr] gap-4 items-center rounded-xl border border-[rgba(244,241,234,0.16)] bg-[rgba(10,24,26,0.72)] p-4">
      <div className="hidden sm:block civy-real-tpl-thumb">
        <ScaledRealResume resume={resume} cropRatio={0.72} />
      </div>
      <div className="space-y-3">
        <div>
          <p
            className="text-2xl sm:text-3xl text-[#f4f1ea]"
            style={{ fontFamily: "var(--font-civy-display), Georgia, serif" }}
          >
            {t("howDemoReady")}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#d7d2c6]">
            {t("howDemoReadyDesc")} ({selectedTemplate})
          </p>
        </div>
        <div className="rounded-lg border border-[rgba(244,241,234,0.16)] bg-[rgba(13,29,31,0.75)] px-3 py-2 text-xs text-[#d9f7be] font-mono">
          https://civy.live/p/clara-{selectedTemplate}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onCopy} className="civy-btn-outline">
            {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            <span>{copied ? "Copied" : t("howDemoCopyLink")}</span>
          </button>
          <StudioTransitionLink href="/dashboard" className="civy-btn-primary">
            <span>{t("howDemoDownload")}</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </StudioTransitionLink>
        </div>
      </div>
    </div>
  );
}

function WorkflowTabsHeader({
  tabs,
  stage,
  autoCycle,
  onSelectStage,
  onToggleAuto,
}: {
  tabs: readonly { id: WorkflowStage; label: string; desc: string }[];
  stage: WorkflowStage;
  autoCycle: boolean;
  onSelectStage: (next: WorkflowStage) => void;
  onToggleAuto: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Resume workflow steps">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={stage === tab.id}
            className="civy-locale-chip"
            data-active={stage === tab.id}
            onClick={() => {
              onSelectStage(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="civy-mini-action"
        onClick={onToggleAuto}
        aria-label={autoCycle ? "Pause workflow showcase" : "Play workflow showcase"}
      >
        {autoCycle ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
        <span>{autoCycle ? "Pause" : "Auto"}</span>
      </button>
    </div>
  );
}

export function WorkflowShowcase(): React.JSX.Element {
  const t = useTranslations("landing");
  const [stage, setStage] = useState<WorkflowStage>("style");
  const [autoCycle, setAutoCycle] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [restored, setRestored] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isStaticPreviewEnv()) {
      const stopId = window.setTimeout(() => {
        setAutoCycle(false);
      }, 0);
      return () => {
        window.clearTimeout(stopId);
      };
    }
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      setStage((prev) => {
        const nextIdx = (STAGE_ORDER.indexOf(prev) + 1) % STAGE_ORDER.length;
        return STAGE_ORDER[nextIdx] ?? "style";
      });
    }, 4400);
    return () => {
      window.clearInterval(id);
    };
  }, [autoCycle]);

  const tabs: readonly { id: WorkflowStage; label: string; desc: string }[] = [
    { id: "style", label: t("howStep1Title"), desc: t("howStep1Desc") },
    { id: "blocks", label: t("howStep2Title"), desc: t("howStep2Desc") },
    { id: "export", label: t("howStep3Title"), desc: t("howStep3Desc") },
  ];
  const activeTab = tabs.find((item) => item.id === stage) ?? tabs[0];

  const handleCopy = (): void => {
    setAutoCycle(false);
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
    <div className="civy-studio-frame p-4 space-y-3.5">
      <WorkflowTabsHeader
        tabs={tabs}
        stage={stage}
        autoCycle={autoCycle}
        onSelectStage={(next) => {
          setAutoCycle(false);
          setStage(next);
        }}
        onToggleAuto={() => {
          setAutoCycle((prev) => !prev);
        }}
      />

      {activeTab ? <p className="text-xs sm:text-sm text-[#d7d2c6]">{activeTab.desc}</p> : null}

      {stage === "style" ? (
        <RealTemplateGrid
          selectedTemplate={selectedTemplate}
          onSelect={(id) => {
            setAutoCycle(false);
            setSelectedTemplate(id);
          }}
        />
      ) : null}
      {stage === "blocks" ? (
        <AtsAndHistoryPanel
          restored={restored}
          onToggleRestore={() => {
            setAutoCycle(false);
            setRestored((prev) => !prev);
          }}
        />
      ) : null}
      {stage === "export" ? (
        <ExportStudioPanel
          selectedTemplate={selectedTemplate}
          copied={copied}
          onCopy={handleCopy}
        />
      ) : null}
    </div>
  );
}
