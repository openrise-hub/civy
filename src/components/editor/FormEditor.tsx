"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BookCopy,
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
import { classifySectionCategory, type LibraryCategory } from "@/lib/resumes/cross-cv-library";
import type { Section } from "@/types/resume";
import { PersonalInfoForm } from "@/components/editor/forms/PersonalInfoForm";
import { SectionManager } from "@/components/editor/SectionManager";
import { ReadinessPill } from "@/components/editor/ReadinessPill";
import { CrossCvLibraryDialog } from "@/components/editor/CrossCvLibraryDialog";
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
  onOpenLibrary,
}: {
  disabled: boolean;
  onAdd: (key: PresetKey, label: string) => void;
  onOpenLibrary?: (() => void) | undefined;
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
          {onOpenLibrary ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenLibrary();
              }}
              className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-border px-2.5 py-2 pt-2.5 text-start text-xs font-medium text-primary transition-colors hover:bg-muted"
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary/8 text-primary">
                <BookCopy className="size-3.5" />
              </span>
              <span className="truncate">{t("reuseFromOtherCvs")}</span>
            </button>
          ) : null}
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

interface LibraryModalState {
  open: boolean;
  sessionKey: number;
  targetSectionId: string | null;
  targetSectionTitle: string | null;
  initialCategory: LibraryCategory | "all";
}

const INITIAL_LIBRARY_STATE: LibraryModalState = {
  open: false,
  sessionKey: 0,
  targetSectionId: null,
  targetSectionTitle: null,
  initialCategory: "all",
};

function useLibraryModalState(untitledLabel: string) {
  const [libraryState, setLibraryState] = useState<LibraryModalState>(INITIAL_LIBRARY_STATE);

  const openGlobalLibrary = (): void => {
    setLibraryState((prev) => ({
      open: true,
      sessionKey: prev.sessionKey + 1,
      targetSectionId: null,
      targetSectionTitle: null,
      initialCategory: "all",
    }));
  };

  const openSectionLibrary = (section: Section): void => {
    setLibraryState((prev) => ({
      open: true,
      sessionKey: prev.sessionKey + 1,
      targetSectionId: section.id,
      targetSectionTitle: section.title || untitledLabel,
      initialCategory: classifySectionCategory(section.title, section.content.items),
    }));
  };

  const setOpen = (open: boolean): void => {
    setLibraryState((prev) => ({ ...prev, open }));
  };

  return { libraryState, openGlobalLibrary, openSectionLibrary, setOpen };
}

function FormSectionTabStrip({
  sections,
  activeSectionId,
  onFocusTarget,
}: {
  sections: Section[];
  activeSectionId: string | null;
  onFocusTarget: (target: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button
        type="button"
        onClick={() => { onFocusTarget("personal"); }}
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
            onClick={() => { onFocusTarget(section.id); }}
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
  );
}

export function FormEditor({
  enableSavedProfile = false,
  currentResumeId,
}: {
  enableSavedProfile?: boolean;
  currentResumeId?: string;
} = {}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const sections = useResumeStore((s) => s.resume.sections);
  const activeSectionId = useResumeStore((s) => s.activeSectionId);
  const addSection = useResumeStore((s) => s.addSection);
  const requestFocus = useResumeStore((s) => s.requestFocus);
  const atSectionLimit = sections.length >= RESUME_LIMITS.MAX_SECTIONS;
  const { libraryState, openGlobalLibrary, openSectionLibrary, setOpen } = useLibraryModalState(
    t("untitled"),
  );

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden bg-background">
      <MobileFormQuickTools />

      <div className="flex w-full min-w-0 items-center gap-2 border-b border-border bg-card/75 px-3 py-2">
        <FormSectionTabStrip
          sections={sections}
          activeSectionId={activeSectionId}
          onFocusTarget={requestFocus}
        />

        <div className="flex shrink-0 items-center gap-1.5 border-s border-border ps-2">
          {currentResumeId ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={openGlobalLibrary}
              className="civy-press shrink-0"
            >
              <BookCopy className="size-3.5" />
              <span className="hidden sm:inline">{t("reuseShort")}</span>
            </Button>
          ) : null}
          <AddSectionPopover
            disabled={atSectionLimit}
            onAdd={addSection}
            onOpenLibrary={currentResumeId ? openGlobalLibrary : undefined}
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto w-full min-w-0 max-w-2xl space-y-3.5 p-3 sm:p-4 pb-16">
          <PersonalInfoForm enableSavedProfile={enableSavedProfile} />
          <SectionManager onOpenSectionLibrary={currentResumeId ? openSectionLibrary : undefined} />
        </div>
      </div>

      {currentResumeId ? (
        <CrossCvLibraryDialog
          key={libraryState.sessionKey}
          open={libraryState.open}
          onOpenChange={setOpen}
          currentResumeId={currentResumeId}
          targetSectionId={libraryState.targetSectionId}
          targetSectionTitle={libraryState.targetSectionTitle}
          initialCategory={libraryState.initialCategory}
        />
      ) : null}
    </div>
  );
}
