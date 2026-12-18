"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetDescription, SheetHeader, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { scanResumeForSlop, type BulletDiagnostic } from "@/lib/ai/anti-slop";
import type { GroundedRewrite, InterrogationQuestion } from "@/lib/ai/interrogation";
import { useResumeStore } from "@/stores/useResumeStore";
import type { Resume } from "@/types/resume";
import {
  AntiSlopScoreBanner,
  DiagnosticSelectionList,
  InterrogationQuestionStage,
  InterrogationRewriteStage,
} from "./AntiSlopStages";

type DrawerStage = "scan" | "questions" | "rewrites";

async function callInterrogateApi(payload: Record<string, unknown>): Promise<
  | { ok: true; data: { mode: string; questions?: InterrogationQuestion[]; rewrites?: GroundedRewrite[] } }
  | { ok: false; errorKey: string }
> {
  try {
    const res = await fetch("/api/ai/interrogate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      error?: string;
      mode?: string;
      questions?: InterrogationQuestion[];
      rewrites?: GroundedRewrite[];
    };
    if (!res.ok || data.error || !data.mode) {
      return { ok: false, errorKey: data.error ?? "aiErrorInterrogate" };
    }
    return {
      ok: true,
      data: {
        mode: data.mode,
        ...(data.questions ? { questions: data.questions } : {}),
        ...(data.rewrites ? { rewrites: data.rewrites } : {}),
      },
    };
  } catch {
    return { ok: false, errorKey: "aiErrorInterrogate" };
  }
}

function applyBatchRewritesToResume(resume: Resume, rewrites: GroundedRewrite[]): Resume {
  const byId = new Map(rewrites.map((rw) => [rw.itemId, rw.after]));
  return {
    ...resume,
    sections: resume.sections.map((section) => ({
      ...section,
      content: {
        ...section.content,
        items: section.content.items.map((item) => {
          if (item.type !== "description") return item;
          const nextValue = byId.get(item.id);
          return nextValue !== undefined ? { ...item, value: nextValue } : item;
        }),
      },
    })),
  };
}

function formatAnswersForApi(
  questions: InterrogationQuestion[],
  answers: Record<string, string>,
  skips: Record<string, boolean>,
) {
  return questions.map((q) => ({
    questionId: q.id,
    itemId: q.itemId,
    question: q.prompt,
    answer: skips[q.id]
      ? "No specific metric available; preserve factual scope without inventing numbers."
      : (answers[q.id] ?? "").trim(),
    skipMetric: Boolean(skips[q.id]),
  }));
}

function resolveTargetRole(resume: Resume): string | undefined {
  const cleanRole = (resume.personal.jobTitle ?? "").trim();
  return cleanRole.length > 0 ? cleanRole : undefined;
}

function useInterrogationController(
  resume: Resume,
  diagnostics: BulletDiagnostic[],
) {
  const ta = useTranslations("ai");
  const t = useTranslations("editor.antiSlop");
  const locale = useLocale();
  const updateItem = useResumeStore((s) => s.updateItem);
  const setResume = useResumeStore((s) => s.setResume);

  const [stage, setStage] = useState<DrawerStage>("scan");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(diagnostics.slice(0, 3).map((d) => d.itemId)),
  );
  const [questions, setQuestions] = useState<InterrogationQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skips, setSkips] = useState<Record<string, boolean>>({});
  const [rewrites, setRewrites] = useState<GroundedRewrite[]>([]);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(false);

  const selectedBullets = diagnostics
    .filter((d) => selectedIds.has(d.itemId))
    .slice(0, 5)
    .map((d) => ({ itemId: d.itemId, sectionId: d.sectionId, sectionTitle: d.sectionTitle, text: d.text }));

  const toggleDiagnostic = (itemId: string): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else if (next.size < 5) next.add(itemId);
      return next;
    });
  };

  const startInterrogation = async (): Promise<void> => {
    if (selectedBullets.length === 0) return;
    setLoading(true);
    const outcome = await callInterrogateApi({
      mode: "questions",
      bullets: selectedBullets,
      targetRole: resolveTargetRole(resume),
      locale,
    });
    setLoading(false);
    if (!outcome.ok || !outcome.data.questions) {
      toastManager.add({ type: "error", title: ta(outcome.ok ? "aiErrorInterrogate" : outcome.errorKey) });
      return;
    }
    setQuestions(outcome.data.questions);
    setAnswers({});
    setSkips({});
    setStage("questions");
  };

  const synthesizeRewrites = async (): Promise<void> => {
    setLoading(true);
    const outcome = await callInterrogateApi({
      mode: "synthesize",
      bullets: selectedBullets,
      answers: formatAnswersForApi(questions, answers, skips),
      targetRole: resolveTargetRole(resume),
      locale,
    });
    setLoading(false);
    if (!outcome.ok || !outcome.data.rewrites) {
      toastManager.add({ type: "error", title: ta(outcome.ok ? "aiErrorInterrogate" : outcome.errorKey) });
      return;
    }
    setRewrites(outcome.data.rewrites);
    setAppliedIds(new Set());
    setStage("rewrites");
  };

  const applyOne = (rw: GroundedRewrite): void => {
    updateItem(rw.sectionId, rw.itemId, { value: rw.after });
    setAppliedIds((prev) => new Set(prev).add(rw.itemId));
    toastManager.add({ type: "success", title: t("appliedToast") });
  };

  const applyAll = (): void => {
    setResume(applyBatchRewritesToResume(resume, rewrites));
    setAppliedIds(new Set(rewrites.map((rw) => rw.itemId)));
    toastManager.add({ type: "success", title: t("appliedAllToast") });
  };

  return {
    stage, setStage, selectedIds, toggleDiagnostic, questions, answers, skips,
    setAnswers, setSkips, rewrites, appliedIds, loading,
    startInterrogation, synthesizeRewrites, applyOne, applyAll,
  };
}

export function AntiSlopDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.antiSlop");
  const resume = useResumeStore((s) => s.resume);
  const audit = useMemo(() => scanResumeForSlop(resume), [resume]);
  const diagnosticMap = useMemo(
    () => new Map(audit.diagnostics.map((d) => [d.itemId, d])),
    [audit.diagnostics],
  );
  const ctrl = useInterrogationController(resume, audit.diagnostics);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPopup side="right" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShieldAlertIcon className="size-4 text-primary" />
            <span>{t("title")}</span>
          </SheetTitle>
          <SheetDescription>{t("subtitle")}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
          <AntiSlopScoreBanner audit={audit} />

          {audit.diagnostics.length === 0 ? (
            <div className="rounded-lg border border-border bg-muted/30 p-4 text-center space-y-1.5">
              <ShieldCheckIcon className="mx-auto size-5 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-medium text-foreground">{t("allClearTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("allClearBody")}</p>
            </div>
          ) : null}

          {ctrl.stage === "scan" && audit.diagnostics.length > 0 ? (
            <div className="space-y-4">
              <Button
                type="button"
                onClick={() => { void ctrl.startInterrogation(); }}
                disabled={ctrl.loading || ctrl.selectedIds.size === 0}
                className="w-full"
              >
                {ctrl.loading ? (
                  <ThinkingOrb state="searching" size={20} aria-label={t("interrogatingAria")} />
                ) : (
                  <ShieldAlertIcon className="size-4" />
                )}
                <span>{ctrl.loading ? t("interrogating") : t("interrogateAction")}</span>
              </Button>
              <DiagnosticSelectionList
                diagnostics={audit.diagnostics}
                selectedIds={ctrl.selectedIds}
                onToggle={ctrl.toggleDiagnostic}
              />
            </div>
          ) : null}

          {ctrl.stage === "questions" ? (
            <InterrogationQuestionStage
              questions={ctrl.questions}
              diagnosticMap={diagnosticMap}
              answers={ctrl.answers}
              skips={ctrl.skips}
              loading={ctrl.loading}
              onAnswerChange={(id, value) => { ctrl.setAnswers((prev) => ({ ...prev, [id]: value })); }}
              onToggleSkip={(id) => { ctrl.setSkips((prev) => ({ ...prev, [id]: !prev[id] })); }}
              onSynthesize={() => { void ctrl.synthesizeRewrites(); }}
              onBack={() => { ctrl.setStage("scan"); }}
            />
          ) : null}

          {ctrl.stage === "rewrites" ? (
            <InterrogationRewriteStage
              rewrites={ctrl.rewrites}
              appliedIds={ctrl.appliedIds}
              onApplyOne={ctrl.applyOne}
              onApplyAll={ctrl.applyAll}
              onBack={() => { ctrl.setStage("questions"); }}
            />
          ) : null}
        </div>
      </SheetPopup>
    </Sheet>
  );
}
