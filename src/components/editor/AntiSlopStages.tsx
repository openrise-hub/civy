"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CheckIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BulletDiagnostic, ResumeSignalAudit } from "@/lib/ai/anti-slop";
import type { GroundedRewrite, InterrogationQuestion } from "@/lib/ai/interrogation";

function scoreToneClass(score: number): string {
  if (score >= 85) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 65) return "text-amber-600 dark:text-amber-400";
  return "text-destructive";
}

export function AntiSlopScoreBanner({
  audit,
}: {
  audit: ResumeSignalAudit;
}): React.JSX.Element {
  const t = useTranslations("editor.antiSlop");

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-muted-foreground">{t("scoreLabel")}</p>
          <p className={`text-2xl font-bold tabular-nums ${scoreToneClass(audit.signalScore)}`}>
            {audit.signalScore}
            <span className="text-xs font-normal text-muted-foreground"> / 100</span>
          </p>
        </div>
        {audit.weakItemCount === 0 ? (
          <Badge variant="success" size="sm">
            <ShieldCheckIcon className="size-3" />
            <span>{t("cleanBadge")}</span>
          </Badge>
        ) : (
          <Badge variant="warning" size="sm">
            <ShieldAlertIcon className="size-3" />
            <span>{t("weakCountBadge", { count: audit.weakItemCount })}</span>
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <Badge variant="outline" size="sm">
          {t("statCliches", { count: audit.clicheCount })}
        </Badge>
        <Badge variant="outline" size="sm">
          {t("statVague", { count: audit.vagueImpactCount })}
        </Badge>
        <Badge variant="outline" size="sm">
          {t("statPassive", { count: audit.passiveDutyCount })}
        </Badge>
      </div>
    </div>
  );
}

export function DiagnosticSelectionList({
  diagnostics,
  selectedIds,
  onToggle,
}: {
  diagnostics: BulletDiagnostic[];
  selectedIds: Set<string>;
  onToggle: (itemId: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.antiSlop");

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{t("selectPrompt")}</span>
        <span className="tabular-nums">{selectedIds.size} / 5</span>
      </div>
      {diagnostics.map((item) => {
        const checked = selectedIds.has(item.itemId);
        const disabled = !checked && selectedIds.size >= 5;
        return (
          <label
            key={item.itemId}
            className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
              checked ? "border-primary/50 bg-primary/5" : "border-border bg-card"
            } ${disabled ? "opacity-60" : "cursor-pointer hover:border-border/80"}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => { onToggle(item.itemId); }}
              className="mt-0.5 size-4 rounded border-input accent-primary cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {item.sectionTitle}
                </span>
                <Badge variant={item.severity === "high" ? "destructive" : "secondary"} size="sm">
                  {t(`severity.${item.severity}`)}
                </Badge>
              </div>
              <p className="line-clamp-3 text-xs leading-relaxed text-foreground">{item.text}</p>
              <div className="flex flex-wrap gap-1">
                {item.reasons.map((reason) => (
                  <Badge key={reason} variant="outline" size="sm">
                    {t(`reasons.${reason}`)}
                  </Badge>
                ))}
                {item.matchedPhrases.slice(0, 3).map((phrase) => (
                  <span
                    key={phrase}
                    className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300"
                  >
                    {phrase}
                  </span>
                ))}
              </div>
            </div>
          </label>
        );
      })}
    </div>
  );
}

export function InterrogationQuestionStage({
  questions,
  diagnosticMap,
  answers,
  skips,
  loading,
  onAnswerChange,
  onToggleSkip,
  onSynthesize,
  onBack,
}: {
  questions: InterrogationQuestion[];
  diagnosticMap: Map<string, BulletDiagnostic>;
  answers: Record<string, string>;
  skips: Record<string, boolean>;
  loading: boolean;
  onAnswerChange: (questionId: string, value: string) => void;
  onToggleSkip: (questionId: string) => void;
  onSynthesize: () => void;
  onBack: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.antiSlop");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button type="button" size="xs" variant="ghost" onClick={onBack} disabled={loading}>
          <ArrowLeftIcon className="size-3.5" />
          <span>{t("backToScan")}</span>
        </Button>
        <span className="text-xs text-muted-foreground">{t("questionsIntro")}</span>
      </div>

      <div className="space-y-3">
        {questions.map((q) => {
          const parent = diagnosticMap.get(q.itemId);
          const skipped = Boolean(skips[q.id]);
          return (
            <div key={q.id} className="rounded-lg border border-border bg-card p-3.5 space-y-2">
              {parent ? (
                <p className="line-clamp-2 border-l-2 border-primary/40 pl-2 text-[11px] text-muted-foreground">
                  {parent.text}
                </p>
              ) : null}
              <p className="text-xs font-medium text-foreground">{q.prompt}</p>
              <textarea
                rows={2}
                value={answers[q.id] ?? ""}
                onChange={(e) => { onAnswerChange(q.id, e.target.value); }}
                placeholder={q.placeholder}
                disabled={loading || skipped}
                maxLength={1000}
                className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/24 disabled:opacity-50"
              />
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={skipped}
                  onChange={() => { onToggleSkip(q.id); }}
                  disabled={loading}
                  className="size-3.5 rounded border-input accent-primary"
                />
                <span>{t("noMetricAvailable")}</span>
              </label>
            </div>
          );
        })}
      </div>

      <Button type="button" onClick={onSynthesize} disabled={loading} className="w-full">
        {loading ? (
          <ThinkingOrb state="searching" size={20} aria-label={t("rewritingAria")} />
        ) : (
          <ShieldCheckIcon className="size-4" />
        )}
        <span>{loading ? t("synthesizing") : t("synthesizeAction")}</span>
      </Button>
    </div>
  );
}

export function InterrogationRewriteStage({
  rewrites,
  appliedIds,
  onApplyOne,
  onApplyAll,
  onBack,
}: {
  rewrites: GroundedRewrite[];
  appliedIds: Set<string>;
  onApplyOne: (rewrite: GroundedRewrite) => void;
  onApplyAll: () => void;
  onBack: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.antiSlop");
  const allApplied = rewrites.every((rw) => appliedIds.has(rw.itemId));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button type="button" size="xs" variant="ghost" onClick={onBack}>
          <ArrowLeftIcon className="size-3.5" />
          <span>{t("backToQuestions")}</span>
        </Button>
        <Button type="button" size="xs" onClick={onApplyAll} disabled={allApplied}>
          <CheckIcon className="size-3.5" />
          <span>{allApplied ? t("allApplied") : t("applyAll")}</span>
        </Button>
      </div>

      <div className="space-y-3">
        {rewrites.map((rw) => {
          const isApplied = appliedIds.has(rw.itemId);
          return (
            <div key={rw.itemId} className="rounded-lg border border-border bg-card p-3.5 space-y-2.5">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("beforeLabel")}
                </span>
                <p className="rounded bg-muted/60 p-2 text-xs text-muted-foreground line-through whitespace-pre-line">
                  {rw.before}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                  {t("afterLabel")}
                </span>
                <p className="rounded border border-primary/25 bg-primary/5 p-2 text-xs text-foreground whitespace-pre-line">
                  {rw.after}
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">{rw.rationale}</p>
              <Button
                type="button"
                size="xs"
                variant={isApplied ? "outline" : "default"}
                disabled={isApplied}
                onClick={() => { onApplyOne(rw); }}
              >
                <CheckIcon className="size-3" />
                <span>{isApplied ? t("appliedOne") : t("applyOne")}</span>
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
