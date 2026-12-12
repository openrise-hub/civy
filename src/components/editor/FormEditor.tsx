"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import {
  BriefcaseIcon,
  GraduationCapIcon,
  PlusIcon,
  TextIcon,
  WrenchIcon,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useResumeStore, SECTION_TEMPLATES } from "@/stores/useResumeStore";
import { RESUME_LIMITS } from "@/constants/limits";
import { PersonalInfoForm } from "@/components/editor/forms/PersonalInfoForm";
import { SectionManager } from "@/components/editor/SectionManager";

const SECTION_ICON_MAP = {
  experience: BriefcaseIcon,
  education: GraduationCapIcon,
  skills: WrenchIcon,
  summary: TextIcon,
  custom: PlusIcon,
} as const;

export function FormEditor(): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const sectionsCount = useResumeStore((s) => s.resume.sections.length);
  const addSection = useResumeStore((s) => s.addSection);
  const atSectionLimit = sectionsCount >= RESUME_LIMITS.MAX_SECTIONS;
  const sectionKeys = Object.keys(SECTION_TEMPLATES) as (keyof typeof SECTION_ICON_MAP)[];

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-card/70 px-3 py-2">
        {sectionKeys.map((key) => {
          const Icon = SECTION_ICON_MAP[key];
          return (
            <Button
              key={key}
              variant="outline"
              size="xs"
              disabled={atSectionLimit}
              onClick={() => { addSection(key, t(key)); }}
              className="shrink-0 text-xs add-section-btn"
            >
              <Icon className="size-3.5 text-primary" />
              <span>{t(key)}</span>
            </Button>
          );
        })}
      </div>

      <ScrollArea className="flex-1">
        <div className="mx-auto w-full max-w-2xl space-y-3.5 p-4 pb-12">
          <PersonalInfoForm />
          <SectionManager />
        </div>
      </ScrollArea>
    </div>
  );
}
