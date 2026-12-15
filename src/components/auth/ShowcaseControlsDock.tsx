"use client";

import type React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { SHOWCASE_TEMPLATES } from "@/components/landing/demo-resume-data";

type ShowcaseTemplateId = (typeof SHOWCASE_TEMPLATES)[number]["id"];

const TEMPLATE_SWATCHES: Record<ShowcaseTemplateId, string> = {
  carbon: "#0B1215",
  executive: "#1E293B",
  classic: "#1E3A5F",
  creative: "#059669",
  minimal: "#52626A",
};

export function ShowcaseControlsDock({
  activeIndex,
  onSelect,
  onStep,
}: {
  activeIndex: number;
  onSelect: (idx: number) => void;
  onStep: (delta: number) => void;
}): React.JSX.Element {
  const t = useTranslations("auth.showcase");
  const tTpl = useTranslations("templates.names");
  const activeTemplate = SHOWCASE_TEMPLATES[activeIndex] ?? SHOWCASE_TEMPLATES[0];

  return (
    <div className="civy-auth-dock">
      <div className="space-y-1">
        <p className="civy-auth-showcase-quote">{t("subtitle")}</p>
        <p className="whitespace-nowrap text-xs font-medium leading-5 text-[#52626A]">
          {tTpl(activeTemplate.id)} · {t(`notes.${activeTemplate.id}`)}
        </p>
      </div>
      <div
        className="flex flex-nowrap items-center justify-center gap-1"
        role="group"
        aria-label={t("chooseTemplateAria")}
      >
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(-1);
          }}
          aria-label={t("prevTemplateAria")}
        >
          <ChevronLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        {SHOWCASE_TEMPLATES.map((tpl, idx) => (
          <button
            key={tpl.id}
            type="button"
            className="civy-auth-pill inline-flex items-center gap-1.5"
            data-active={idx === activeIndex}
            onClick={() => {
              onSelect(idx);
            }}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full border border-black/10"
              style={{ backgroundColor: TEMPLATE_SWATCHES[tpl.id] }}
            />
            <span>{tTpl(tpl.id)}</span>
          </button>
        ))}
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(1);
          }}
          aria-label={t("nextTemplateAria")}
        >
          <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
