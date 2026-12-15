"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpenIcon } from "lucide-react";
import { SECTION_TEMPLATES } from "@/stores/useResumeStore";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface SectionInfoEntry {
  layoutKey: "list" | "grid";
  itemKeys: string[];
}

const DEFAULT_SECTION_INFO: SectionInfoEntry = {
  layoutKey: "list",
  itemKeys: ["custom1", "custom2"],
};

const SECTION_INFO: Record<string, SectionInfoEntry> = {
  experience: {
    layoutKey: "list",
    itemKeys: ["experience1", "experience2", "experience3"],
  },
  education: {
    layoutKey: "list",
    itemKeys: ["education1", "education2", "education3"],
  },
  skills: {
    layoutKey: "grid",
    itemKeys: ["skills1"],
  },
  summary: {
    layoutKey: "list",
    itemKeys: ["summary1"],
  },
  custom: DEFAULT_SECTION_INFO,
};

export function SectionGuide({
  iconOnly = false,
}: {
  isCollapsed?: boolean;
  iconOnly?: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const tForm = useTranslations("editor.formEditor");
  const [open, setOpen] = useState(false);

  const sectionKeys = Object.keys(SECTION_TEMPLATES);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size={iconOnly ? "icon-sm" : "sm"}
        onClick={() => { setOpen(true); }}
        aria-label={t("sections")}
        className="text-muted-foreground hover:text-foreground"
      >
        <BookOpenIcon className="size-4" />
        {!iconOnly ? <span>{t("sections")}</span> : null}
      </Button>

      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t("sectionGuideTitle")}</DialogTitle>
          <DialogDescription>{t("sectionGuideDesc")}</DialogDescription>
        </DialogHeader>

        <DialogPanel>
          <div className="flex flex-col gap-4">
            {sectionKeys.map((key) => {
              const info = SECTION_INFO[key] ?? DEFAULT_SECTION_INFO;
              return (
                <div key={key} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm">{tForm(key)}</h3>
                    <span className="text-xs text-muted-foreground capitalize bg-muted px-2 py-0.5 rounded">
                      {tForm(`sectionGuide.${info.layoutKey}`)}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {info.itemKeys.map((itemKey) => (
                      <li
                        key={itemKey}
                        className="text-xs text-muted-foreground ps-3 relative before:absolute before:start-0 before:top-2 before:w-1 before:h-1 before:rounded-full before:bg-muted-foreground/40"
                      >
                        {tForm(`sectionGuide.${itemKey}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}
