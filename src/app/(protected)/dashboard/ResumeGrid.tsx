"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Lock, Plus, Upload } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { useDashboardShell } from "@/components/app/DashboardShellContext";
import { useUser } from "@/contexts/UserContext";
import { createResumeSafe } from "@/lib/resumes/actions";
import type { ResumeListItem } from "@/lib/resumes/queries";
import type { Folder } from "@/lib/folders/actions";
import { ResumeCard } from "./ResumeCard";

interface ResumeGridProps {
  resumes: ResumeListItem[];
  viewCounts: Record<string, number>;
  folders: Folder[];
  isSelectionMode: boolean;
  selectedResumes: Set<string>;
  setSelectedResumes: (selected: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
}

function GridQuickActionTile(): React.JSX.Element {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const shell = useDashboardShell();
  const userState = useUser();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [isCreating, startTransition] = useTransition();

  const handleCreate = (): void => {
    if (userState.isAtLimit && !userState.isPremium) {
      setUpgradeOpen(true);
      return;
    }
    startTransition(async () => {
      const result = await createResumeSafe();
      if (!result.ok) {
        if (result.code === "LIMIT_REACHED") setUpgradeOpen(true);
        else toastManager.add({ type: "error", title: result.error });
        return;
      }
      router.push(`/editor/${result.id}`);
    });
  };

  return (
    <>
      <div className="flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-3 rounded-xl border border-dashed border-border bg-card/45 p-4 sm:p-6 text-start sm:text-center min-h-0 sm:min-h-[304px] transition-colors hover:border-primary/45 hover:bg-card/80">
        <div className="flex items-center sm:flex-col gap-3 min-w-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-2xs">
            {userState.isAtLimit && !userState.isPremium ? <Lock className="size-4" /> : <Plus className="size-4" />}
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-foreground truncate">
              {userState.isAtLimit && !userState.isPremium ? t("unlockMoreResumes") : t("addAnotherResume")}
            </p>
            <p className="hidden sm:block mt-1 text-xs text-muted-foreground max-w-[200px] leading-relaxed">
              {t("startBlankOrImport")}
            </p>
          </div>
        </div>

        <div className="flex items-center sm:flex-col gap-2 shrink-0 sm:w-full sm:max-w-[196px] sm:pt-2">
          <Button size="xs" onClick={handleCreate} disabled={isCreating} className="civy-press sm:w-full justify-center">
            {isCreating ? <ThinkingOrb state="solving" size={20} aria-label={t("creatingResumeAria")} /> : <Plus className="size-3.5" />}
            <span>{userState.isAtLimit && !userState.isPremium ? t("goPro") : t("newResumeShort")}</span>
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => { shell?.setImportOpen(true); }}
            className="civy-press sm:w-full justify-center"
          >
            <Upload className="size-3.5" />
            <span>{t("importShort")}</span>
          </Button>
        </div>
      </div>

      <UpgradeModal
        trigger={null}
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        isPremium={userState.isPremium}
        currentTier={userState.profile?.premium_tier ?? null}
      />
    </>
  );
}

export function ResumeGrid({
  resumes,
  viewCounts,
  folders,
  isSelectionMode,
  selectedResumes,
  setSelectedResumes,
}: ResumeGridProps): React.JSX.Element {
  const t = useTranslations("dashboard");
  const toggleSelect = (id: string): void => {
    setSelectedResumes((prev: Set<string>) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="w-full">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resumes.map((resume) => {
          const isSelected = selectedResumes.has(resume.id);
          const resumeLabel = resume.title || t("resumeFallback");
          return (
            <div key={resume.id} className="relative">
              {isSelectionMode ? (
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={isSelected ? t("deselectResumeAria", { title: resumeLabel }) : t("selectResumeAria", { title: resumeLabel })}
                  onClick={() => { toggleSelect(resume.id); }}
                  className={`absolute inset-0 z-10 cursor-pointer rounded-xl border-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-transparent hover:border-muted-foreground/30"
                  }`}
                >
                  <span className="absolute top-3 left-3">
                    <span
                      className={`flex size-5 items-center justify-center rounded border-2 transition-colors ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/40 bg-background"
                      }`}
                    >
                      {isSelected ? (
                        <svg className="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : null}
                    </span>
                  </span>
                </button>
              ) : null}
              <div inert={isSelectionMode || undefined}>
                <ResumeCard resume={resume} viewCount={viewCounts[resume.id] ?? 0} folders={folders} />
              </div>
            </div>
          );
        })}
        {!isSelectionMode && resumes.length < 3 ? <GridQuickActionTile /> : null}
      </div>
    </div>
  );
}
