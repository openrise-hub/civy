"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, CrownIcon, LayoutTemplateIcon } from "lucide-react";
import { templateRegistry, getAllIndustries, type TemplateEntry } from "@/lib/templates/registry";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { getLayoutVariant } from "@/lib/templates/entry-layout";
import { createJohnDoeResume } from "@/lib/sample-data";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { useResumeStore } from "@/stores/useResumeStore";
import { useUser } from "@/contexts/UserContext";
import { FREE_TEMPLATES, PRO_TEMPLATES } from "@/constants/limits";
import { Button } from "@/components/ui/button";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
import type { Resume } from "@/types/resume";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type TierFilter = "all" | "free" | "pro";

function hasResumeContent(resume: Resume): boolean {
  if (resume.personal.fullName.trim().length > 0) return true;
  return resume.sections.some((section) =>
    section.content.items.some((item) => item.visible),
  );
}

function TemplateCard({
  entry,
  previewResume,
  isActive,
  isLocked,
  onSelect,
  tInd,
  tTmpl,
}: {
  entry: TemplateEntry;
  previewResume: Resume;
  isActive: boolean;
  isLocked: boolean;
  onSelect: () => void;
  tInd: (key: string) => string;
  tTmpl: (key: string, values?: Record<string, string | number>) => string;
}): React.JSX.Element {
  const layoutBadge = tTmpl(`layouts.${getLayoutVariant(entry.config)}`);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex flex-col overflow-hidden rounded-xl border text-start transition-[border-color,box-shadow] duration-150 hover:border-foreground/30 hover:shadow-md ${
        isActive ? "border-primary ring-2 ring-primary/20" : "border-border bg-card"
      }`}
    >
      <div className="pointer-events-none absolute top-2.5 start-2.5 z-10 rounded-md bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground/80 shadow-xs backdrop-blur-xs border border-border/60">
        {layoutBadge}
      </div>

      {isActive ? (
        <div className="absolute top-2.5 end-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
          <Check className="size-3.5" />
        </div>
      ) : null}

      {!isActive && entry.isPro ? (
        <div
          className={`absolute top-2.5 end-2.5 z-10 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide shadow-xs ${
            isLocked
              ? "bg-foreground text-background"
              : "bg-primary/15 text-primary border border-primary/30"
          }`}
        >
          <CrownIcon className="size-2.5" />
          <span>{tTmpl("proBadge")}</span>
        </div>
      ) : null}

      <div className="h-52 w-full overflow-hidden border-b border-border bg-[var(--civy-desk)]">
        <ResumeThumbnail
          resume={previewResume}
          templateOverride={entry.id}
          className="h-full w-full"
          insetPadding={12}
          hoverLift
        />
      </div>

      <div className="p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display font-semibold text-sm text-foreground truncate">
            {tTmpl(`names.${entry.id}`)}
          </span>
          {entry.isPro && isLocked ? (
            <span className="text-[10px] font-medium text-primary shrink-0">
              {tTmpl("previewLive")}
            </span>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
          {tTmpl(`descriptions.${entry.id}`)}
        </p>
        <div className="flex flex-wrap gap-1 pt-0.5">
          {entry.industries.slice(0, 3).map((ind) => (
            <span
              key={ind}
              className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium"
            >
              {tInd(ind)}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}

function TierFilterTabs({
  tier,
  onChange,
  tTmpl,
}: {
  tier: TierFilter;
  onChange: (next: TierFilter) => void;
  tTmpl: (key: string, values?: Record<string, string | number>) => string;
}): React.JSX.Element {
  const totalCount = FREE_TEMPLATES.length + PRO_TEMPLATES.length;
  const options: { id: TierFilter; label: string }[] = [
    { id: "all", label: tTmpl("tiers.all", { count: totalCount }) },
    { id: "free", label: tTmpl("tiers.free", { count: FREE_TEMPLATES.length }) },
    { id: "pro", label: tTmpl("tiers.pro", { count: PRO_TEMPLATES.length }) },
  ];

  return (
    <div className="inline-flex items-center gap-1 rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => { onChange(option.id); }}
          className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
            tier === option.id
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function IndustryFilterStrip({
  industries,
  activeFilter,
  allLabel,
  onChange,
  tInd,
}: {
  industries: string[];
  activeFilter: string | null;
  allLabel: string;
  onChange: (next: string | null) => void;
  tInd: (key: string) => string;
}): React.JSX.Element {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-3 -mx-1 px-1 mb-4 border-b border-border">
      <button
        type="button"
        onClick={() => { onChange(null); }}
        className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
          !activeFilter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
        }`}
      >
        {allLabel}
      </button>
      {industries.map((ind) => (
        <button
          key={ind}
          type="button"
          onClick={() => { onChange(ind); }}
          className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-md transition-colors ${
            activeFilter === ind ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
          }`}
        >
          {tInd(ind)}
        </button>
      ))}
    </div>
  );
}

function filterTemplates(tier: TierFilter, industry: string | null): TemplateEntry[] {
  let all = Object.values(templateRegistry);
  if (tier === "free") all = all.filter((entry) => !entry.isPro);
  if (tier === "pro") all = all.filter((entry) => entry.isPro);
  return industry ? all.filter((entry) => entry.industries.includes(industry)) : all;
}

function TemplateTriggerButton({
  iconOnly,
  label,
  ariaLabel,
  proBadgeLabel,
  accentDotColor,
  showProPill,
  onClick,
}: {
  iconOnly: boolean;
  label: string;
  ariaLabel: string;
  proBadgeLabel: string;
  accentDotColor: string;
  showProPill: boolean;
  onClick: () => void;
}): React.JSX.Element {
  return (
    <Button
      variant="ghost"
      size={iconOnly ? "icon-sm" : "sm"}
      onClick={onClick}
      aria-label={ariaLabel}
      className="civy-press text-foreground/85 hover:text-foreground hover:bg-card"
    >
      {iconOnly ? (
        <LayoutTemplateIcon className="size-4" />
      ) : (
        <>
          <span
            className="size-2.5 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/20"
            style={{ backgroundColor: accentDotColor }}
            aria-hidden="true"
          />
          <span className="truncate max-w-32 font-medium">{label}</span>
          {showProPill ? (
            <span className="rounded bg-primary/15 px-1 py-0.5 text-[9px] font-semibold text-primary">
              {proBadgeLabel}
            </span>
          ) : null}
        </>
      )}
    </Button>
  );
}

export function TemplatePicker({
  triggerLabel,
  iconOnly = false,
}: {
  isCollapsed?: boolean;
  triggerLabel?: string;
  iconOnly?: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const tInd = useTranslations("industries");
  const tTmpl = useTranslations("templates");
  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState<TierFilter>("all");
  const [filter, setFilter] = useState<string | null>(null);
  const resume = useResumeStore((s) => s.resume);
  const setTemplate = useResumeStore((s) => s.setTemplate);
  const { isPremium } = useUser();

  const currentTemplate = resume.metadata.template || "modern";
  const allIndustries = useMemo(() => getAllIndustries(), []);
  const sampleResume = useMemo(
    () =>
      hydrateResumeFromRecord({
        id: "template-picker-sample",
        title: tTmpl("sampleResume"),
        isPublic: false,
        data: { ...createJohnDoeResume("modern") },
      }),
    [tTmpl],
  );
  const previewResume = hasResumeContent(resume) ? resume : sampleResume;
  const templates = useMemo(() => filterTemplates(tier, filter), [filter, tier]);
  const activeEntry = Object.values(templateRegistry).find((entry) => entry.id === currentTemplate);
  const activeName = activeEntry ? tTmpl(`names.${activeEntry.id}`) : currentTemplate;
  const accentDotColor = useMemo(() => {
    const resolved = resolveTemplateConfig(currentTemplate, resume.metadata.templateConfig);
    return resolved.colors.sectionTitles.trim() || (resume.metadata.colors.accents[0] ?? "#059669");
  }, [currentTemplate, resume.metadata.templateConfig, resume.metadata.colors.accents]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <TemplateTriggerButton
        iconOnly={iconOnly}
        label={triggerLabel ?? activeName}
        ariaLabel={t("templates")}
        proBadgeLabel={tTmpl("proBadge")}
        accentDotColor={accentDotColor}
        showProPill={Boolean(activeEntry?.isPro && !isPremium)}
        onClick={() => { setOpen(true); }}
      />

      <DialogContent className="sm:max-w-[920px] max-h-[88vh]">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-3 pe-6">
            <div>
              <DialogTitle>{t("chooseTemplate")}</DialogTitle>
              <DialogDescription>{t("chooseTemplateDesc")}</DialogDescription>
            </div>
            <TierFilterTabs tier={tier} onChange={setTier} tTmpl={tTmpl} />
          </div>
        </DialogHeader>
        <DialogPanel>
          <IndustryFilterStrip
            industries={allIndustries}
            activeFilter={filter}
            allLabel={t("all")}
            onChange={setFilter}
            tInd={tInd}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map((entry) => (
              <TemplateCard
                key={entry.id}
                entry={entry}
                previewResume={previewResume}
                isActive={currentTemplate === entry.id}
                isLocked={entry.isPro && !isPremium}
                onSelect={() => {
                  setTemplate(entry.id);
                  setOpen(false);
                }}
                tInd={tInd}
                tTmpl={tTmpl}
              />
            ))}
          </div>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}
