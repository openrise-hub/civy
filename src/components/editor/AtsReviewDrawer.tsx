"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, GitForkIcon, PlusIcon, SearchCheckIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetHeader, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { useUser } from "@/contexts/UserContext";
import { useResumeStore } from "@/stores/useResumeStore";
import { duplicateAndTailorResume } from "@/lib/resumes/workspace-actions";

export interface AtsAnalysisResult {
  score: number;
  rewrittenResume: string;
  topIssues: string[];
  keywordGaps: string[];
  matchVerdict?: string;
}

interface AtsApiResponse extends Partial<AtsAnalysisResult> {
  error?: string;
}

function toAtsResult(data: AtsApiResponse, score: number): AtsAnalysisResult {
  return {
    score,
    rewrittenResume: data.rewrittenResume ?? "",
    topIssues: data.topIssues ?? [],
    keywordGaps: data.keywordGaps ?? [],
    ...(data.matchVerdict ? { matchVerdict: data.matchVerdict } : {}),
  };
}

export async function requestAtsAnalysis(
  resumeText: string,
  jobDescription: string,
  locale: string,
): Promise<{ ok: true; result: AtsAnalysisResult } | { ok: false; errorKey: string }> {
  try {
    const res = await fetch("/api/ai/ats-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resumeText,
        jobDescription: jobDescription.trim() || undefined,
        locale,
      }),
    });
    const data = (await res.json()) as AtsApiResponse;
    if (!res.ok || data.error || typeof data.score !== "number") {
      return { ok: false, errorKey: data.error ?? "aiErrorAtsAnalysis" };
    }
    return { ok: true, result: toAtsResult(data, data.score) };
  } catch {
    return { ok: false, errorKey: "aiErrorAtsAnalysis" };
  }
}

function KeywordGapsBlock({
  keywords,
  addedKeywords,
  onAddKeyword,
  onAddAll,
}: {
  keywords: string[];
  addedKeywords: Set<string>;
  onAddKeyword: (keyword: string) => void;
  onAddAll: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const remaining = keywords.filter((kw) => !addedKeywords.has(kw.toLowerCase()));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">{t("atsKeywordGaps")}</p>
        {remaining.length > 1 ? (
          <button
            type="button"
            onClick={onAddAll}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            Add all to skills
          </button>
        ) : null}
      </div>
      <p className="text-[11px] text-muted-foreground">Click any keyword to add it directly to your Skills section.</p>
      <div className="flex flex-wrap gap-1.5">
        {keywords.map((kw) => {
          const isAdded = addedKeywords.has(kw.toLowerCase());
          return (
            <button
              key={kw}
              type="button"
              disabled={isAdded}
              onClick={() => { onAddKeyword(kw); }}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                isAdded
                  ? "border-primary/40 bg-primary/10 text-primary cursor-default"
                  : "border-destructive/30 bg-destructive/10 text-destructive hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
              }`}
            >
              {isAdded ? <CheckIcon className="size-3" /> : <PlusIcon className="size-3" />}
              <span>{kw}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TailorCopyCard({
  resumeId,
  defaultTitle,
  keywordGaps,
  onLimitReached,
}: {
  resumeId: string;
  defaultTitle: string;
  keywordGaps: string[];
  onLimitReached: () => void;
}): React.JSX.Element {
  const router = useRouter();
  const [targetTitle, setTargetTitle] = useState(`${defaultTitle || "Resume"} (Tailored)`);
  const [isPending, startTransition] = useTransition();

  const handleTailorCopy = (): void => {
    if (!resumeId || isPending) return;
    startTransition(async () => {
      const outcome = await duplicateAndTailorResume({
        sourceId: resumeId,
        targetTitle,
        extraSkills: keywordGaps.slice(0, 12),
      });
      if (!outcome.ok) {
        if (outcome.code === "LIMIT_REACHED") { onLimitReached(); return; }
        toastManager.add({ type: "error", title: outcome.error });
        return;
      }
      toastManager.add({ type: "success", title: "Tailored copy created" });
      router.push(`/editor/${outcome.id}`);
    });
  };

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-foreground">Duplicate &amp; tailor for this role</p>
        <p className="text-[11px] text-muted-foreground">
          Keep your master resume intact and fork a tailored copy pre-filled with missing keywords.
        </p>
      </div>
      <div className="flex gap-2">
        <Input
          value={targetTitle}
          onChange={(e) => { setTargetTitle(e.target.value); }}
          maxLength={100}
          className="h-8 text-xs"
          placeholder="Target role or company"
        />
        <Button size="sm" variant="outline" disabled={isPending || !resumeId} onClick={handleTailorCopy} className="shrink-0">
          {isPending ? <ThinkingOrb state="working" size={20} aria-label="Creating copy" /> : <GitForkIcon className="size-3.5" />}
          <span>Tailor copy</span>
        </Button>
      </div>
    </div>
  );
}

function AtsRewriteBlock({
  originalText,
  rewrittenResume,
}: {
  originalText: string;
  rewrittenResume: string;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const handleCopyRewrite = (): void => {
    void navigator.clipboard.writeText(rewrittenResume).then(() => {
      setCopiedRewrite(true);
      toastManager.add({ type: "success", title: "Rewritten resume copied" });
      setTimeout(() => { setCopiedRewrite(false); }, 2000);
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-foreground">{t("atsRewritten")}</p>
        <Button size="xs" variant="ghost" onClick={handleCopyRewrite}>
          {copiedRewrite ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          <span>{copiedRewrite ? "Copied" : "Copy rewrite"}</span>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("atsPreviewNote")}</p>
      <div className="grid grid-cols-1 gap-3">
        <div className="rounded-lg border border-border bg-muted/30 p-3 max-h-52 overflow-y-auto">
          <p className="text-[11px] font-medium text-muted-foreground mb-1">{t("atsOriginal")}</p>
          <pre className="text-xs whitespace-pre-wrap font-mono text-muted-foreground leading-relaxed">{originalText}</pre>
        </div>
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 max-h-60 overflow-y-auto">
          <p className="text-[11px] font-medium text-primary mb-1">{t("atsRewritten")}</p>
          <pre className="text-xs whitespace-pre-wrap font-mono text-foreground leading-relaxed">{rewrittenResume}</pre>
        </div>
      </div>
    </div>
  );
}

function AtsResultSection({
  result,
  originalText,
  resumeId,
  resumeTitle,
  addedKeywords,
  onAddKeyword,
  onAddAll,
  onLimitReached,
}: {
  result: AtsAnalysisResult;
  originalText: string;
  resumeId: string;
  resumeTitle: string;
  addedKeywords: Set<string>;
  onAddKeyword: (kw: string) => void;
  onAddAll: () => void;
  onLimitReached: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const isStrong = result.score >= 70;

  return (
    <div className="space-y-5 text-sm mt-5 pt-5 border-t border-border">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-muted-foreground">{t("atsScore")}</span>
        <span className={`font-display text-2xl font-bold tabular-nums ${isStrong ? "text-primary" : "text-warning"}`}>
          {result.score} / 100
        </span>
      </div>
      {result.matchVerdict ? (
        <div className="rounded-lg border border-border bg-muted/50 px-3.5 py-2.5 text-sm text-foreground leading-relaxed">
          {result.matchVerdict}
        </div>
      ) : null}
      {result.keywordGaps.length > 0 ? (
        <KeywordGapsBlock keywords={result.keywordGaps} addedKeywords={addedKeywords} onAddKeyword={onAddKeyword} onAddAll={onAddAll} />
      ) : null}
      <TailorCopyCard resumeId={resumeId} defaultTitle={resumeTitle} keywordGaps={result.keywordGaps} onLimitReached={onLimitReached} />
      {result.topIssues.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">{t("atsTopIssues")}</p>
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            {result.topIssues.map((issue, i) => <li key={i}>{issue}</li>)}
          </ul>
        </div>
      ) : null}
      {result.rewrittenResume ? (
        <AtsRewriteBlock originalText={originalText} rewrittenResume={result.rewrittenResume} />
      ) : null}
    </div>
  );
}

export function AtsReviewDrawer({
  open,
  onOpenChange,
  jobDescription,
  onJobDescriptionChange,
  analyzing,
  onRun,
  atsResult,
  originalText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  analyzing: boolean;
  onRun: () => void;
  atsResult: AtsAnalysisResult | null;
  originalText: string;
}): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const userState = useUser();
  const resumeId = useResumeStore((s) => s.resume.id);
  const resumeTitle = useResumeStore((s) => s.resume.title);
  const addSkillKeyword = useResumeStore((s) => s.addSkillKeyword);
  const [addedKeywords, setAddedKeywords] = useState<Set<string>>(() => new Set());
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const handleAddKeyword = (keyword: string): void => {
    addSkillKeyword(keyword);
    setAddedKeywords((prev) => new Set(prev).add(keyword.toLowerCase()));
    toastManager.add({ type: "success", title: `Added "${keyword}" to Skills` });
  };

  const handleAddAll = (): void => {
    if (!atsResult) return;
    const next = new Set(addedKeywords);
    for (const kw of atsResult.keywordGaps) {
      if (!next.has(kw.toLowerCase())) {
        addSkillKeyword(kw);
        next.add(kw.toLowerCase());
      }
    }
    setAddedKeywords(next);
    toastManager.add({ type: "success", title: "Added missing keywords to Skills" });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetPopup side="right" className="w-full sm:max-w-lg">
          <SheetHeader><SheetTitle>{t("atsAnalysis")}</SheetTitle></SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            <div className="space-y-3">
              <textarea
                value={jobDescription}
                onChange={(e) => { onJobDescriptionChange(e.target.value); }}
                placeholder={t("atsJobDescriptionPlaceholder")}
                rows={4}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary resize-none"
              />
              <Button onClick={onRun} disabled={analyzing} className="w-full">
                {analyzing ? <ThinkingOrb state="searching" size={20} aria-label="Analyzing resume" /> : <SearchCheckIcon className="size-4" />}
                {analyzing ? t("atsCheckRunning") : t("atsCheckRun")}
              </Button>
            </div>
            {atsResult ? (
              <AtsResultSection
                result={atsResult}
                originalText={originalText}
                resumeId={resumeId}
                resumeTitle={resumeTitle}
                addedKeywords={addedKeywords}
                onAddKeyword={handleAddKeyword}
                onAddAll={handleAddAll}
                onLimitReached={() => { setUpgradeOpen(true); }}
              />
            ) : null}
          </div>
        </SheetPopup>
      </Sheet>
      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} isPremium={userState.isPremium} currentTier={userState.profile?.premium_tier ?? null} />
    </>
  );
}
