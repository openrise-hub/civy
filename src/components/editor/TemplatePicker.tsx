"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, LayoutTemplateIcon } from "lucide-react";
import { templateRegistry, getAllIndustries, type TemplateEntry } from "@/lib/templates/registry";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { useResumeStore } from "@/stores/useResumeStore";
import { useUser } from "@/contexts/UserContext";
import { PRO_TEMPLATES } from "@/constants/limits";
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

function TemplateCard({
  entry,
  resume,
  isActive,
  onSelect,
  tInd,
}: {
  entry: TemplateEntry;
  resume: Resume;
  isActive: boolean;
  onSelect: () => void;
  tInd: (key: string) => string;
}): React.JSX.Element {
  const key = entry.name.toLowerCase();

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-[border-color,box-shadow] duration-150 hover:border-foreground/30 hover:shadow-md ${
        isActive ? "border-primary ring-2 ring-primary/20" : "border-border bg-card"
      }`}
    >
      {isActive ? (
        <div className="absolute top-2.5 right-2.5 z-10 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
          <Check className="size-3.5" />
        </div>
      ) : null}

      <div className="h-44 w-full overflow-hidden border-b border-border bg-[var(--civy-desk)]">
        <ResumeThumbnail
          resume={resume}
          templateOverride={key}
          className="h-full w-full"
          insetPadding={14}
          hoverLift
        />
      </div>

      <div className="p-3.5 space-y-1.5">
        <div className="font-display font-semibold text-sm text-foreground">{entry.name}</div>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{entry.description}</p>
        <div className="flex flex-wrap gap-1 pt-1">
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
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const resume = useResumeStore((s) => s.resume);
  const setTemplate = useResumeStore((s) => s.setTemplate);
  const { isPremium } = useUser();

  const currentTemplate = resume.metadata.template || "modern";
  const allIndustries = useMemo(() => getAllIndustries(), []);

  const templates = useMemo(() => {
    let all = Object.values(templateRegistry);
    if (!isPremium) {
      all = all.filter((e) => !(PRO_TEMPLATES as readonly string[]).includes(e.name.toLowerCase()));
    }
    return filter ? all.filter((e) => e.industries.includes(filter)) : all;
  }, [filter, isPremium]);

  const activeName =
    templateRegistry[currentTemplate]?.name ??
    currentTemplate.charAt(0).toUpperCase() + currentTemplate.slice(1);
  const accentDotColor = useMemo(() => {
    const resolved = resolveTemplateConfig(currentTemplate, resume.metadata.templateConfig);
    if (resolved.colors.sectionTitles.trim()) return resolved.colors.sectionTitles;
    return resume.metadata.colors.accents[0] ?? "#059669";
  }, [currentTemplate, resume.metadata.templateConfig, resume.metadata.colors.accents]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size={iconOnly ? "icon-sm" : "sm"}
        onClick={() => { setOpen(true); }}
        aria-label={t("templates")}
        className="civy-press text-foreground/85 hover:text-foreground hover:bg-card"
      >
        {iconOnly ? (
          <LayoutTemplateIcon className="size-4" />
        ) : (
          <>
            <span className="size-2.5 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/20" style={{ backgroundColor: accentDotColor }} aria-hidden="true" />
            <span className="truncate max-w-28 font-medium">{triggerLabel ?? activeName}</span>
          </>
        )}
      </Button>

      <DialogContent className="sm:max-w-[780px] max-h-[88vh]">
        <DialogHeader>
          <DialogTitle>{t("chooseTemplate")}</DialogTitle>
          <DialogDescription>{t("chooseTemplateDesc")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <IndustryFilterStrip industries={allIndustries} activeFilter={filter} allLabel={t("all")} onChange={setFilter} tInd={tInd} />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {templates.map((entry) => (
              <TemplateCard
                key={entry.name}
                entry={entry}
                resume={resume}
                isActive={currentTemplate === entry.name.toLowerCase()}
                onSelect={() => { setTemplate(entry.name.toLowerCase()); setOpen(false); }}
                tInd={tInd}
              />
            ))}
          </div>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}
