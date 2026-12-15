"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BriefcaseIcon,
  GraduationCapIcon,
  PlusIcon,
  Redo2,
  TextIcon,
  Undo2,
  UserIcon,
  WrenchIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { useResumeStore, SECTION_TEMPLATES } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import { PersonalInfoForm } from "@/components/editor/forms/PersonalInfoForm";
import { SectionManager } from "@/components/editor/SectionManager";
import { ReadinessPill } from "@/components/editor/ReadinessPill";
import { cn } from "@/lib/utils";

const SECTION_ICON_MAP = {
  experience: BriefcaseIcon,
  education: GraduationCapIcon,
  skills: WrenchIcon,
  summary: TextIcon,
  custom: PlusIcon,
} as const;

type PresetKey = keyof typeof SECTION_ICON_MAP;

function AddSectionPopover({
  disabled,
  onAdd,
}: {
  disabled: boolean;
  onAdd: (key: PresetKey, label: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const [open, setOpen] = useState(false);
  const keys = Object.keys(SECTION_TEMPLATES) as PresetKey[];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="default"
            size="xs"
            disabled={disabled}
            className="civy-press shrink-0 add-section-btn"
          >
            <PlusIcon className="size-3.5" />
            <span>{t("addSection")}</span>
          </Button>
        }
      />
      <PopoverPopup align="end" side="bottom" sideOffset={6} className="w-56 p-1.5">
        <div className="space-y-0.5">
          {keys.map((key) => {
            const Icon = SECTION_ICON_MAP[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onAdd(key, t(key));
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Icon className="size-3.5" />
                </span>
                <span className="truncate">{t(key)}</span>
              </button>
            );
          })}
        </div>
      </PopoverPopup>
    </Popover>
  );
}

function MobileFormQuickTools(): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);

  return (
    <div className="flex md:hidden items-center justify-between gap-2 border-b border-border bg-card/50 px-3 py-1.5">
      <ReadinessPill compact />
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon-xs" disabled={!canUndo} onClick={undo} aria-label={t("undo")}>
          <Undo2 className="size-3.5" />
        </Button>
        <Button variant="ghost" size="icon-xs" disabled={!canRedo} onClick={redo} aria-label={t("redo")}>
          <Redo2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function FormEditor({
  enableSavedProfile = false,
}: {
  enableSavedProfile?: boolean;
} = {}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const sections = useResumeStore((s) => s.resume.sections);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const addSection = useResumeStore((s) => s.addSection);
  const requestFocus = useResumeStore((s) => s.requestFocus);
  const atSectionLimit = sections.length >= RESUME_LIMITS.MAX_SECTIONS;

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden bg-background">
      <MobileFormQuickTools />

      <div className="flex w-full min-w-0 items-center gap-2 border-b border-border bg-card/75 px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => { requestFocus("personal"); }}
            className={cn(
              "civy-press inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
              activeSectionId === null
                ? "bg-primary/12 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <UserIcon className="size-3" />
            <span>{t("personalShort")}</span>
          </button>

          {sections.map((section) => {
            const isActive = activeSectionId === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => { requestFocus(section.id); }}
                className={cn(
                  "civy-press shrink-0 max-w-32 truncate rounded-md px-2 py-1 text-xs font-medium",
                  isActive
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {section.title || t("untitled")}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 border-s border-border ps-2">
          <AddSectionPopover disabled={atSectionLimit} onAdd={addSection} />
        </div>
      </div>

      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto w-full min-w-0 max-w-2xl space-y-3.5 p-3 sm:p-4 pb-16">
          <PersonalInfoForm enableSavedProfile={enableSavedProfile} />
          <SectionManager />
        </div>
      </div>
    </div>
  );
}
