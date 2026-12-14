"use client";

import type React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { SHOWCASE_TEMPLATES } from "@/components/landing/demo-resume-data";

type ShowcaseTemplateId = (typeof SHOWCASE_TEMPLATES)[number]["id"];

const TEMPLATE_DETAILS: Record<ShowcaseTemplateId, { swatch: string; note: string }> = {
  modern: { swatch: "#2563EB", note: "Clean hierarchy, structured grid" },
  executive: { swatch: "#0B1215", note: "Leadership serif, generous margins" },
  classic: { swatch: "#1E3A5F", note: "Editorial serif, crisp dividers" },
  creative: { swatch: "#059669", note: "Bold accent, expressive balance" },
  minimal: { swatch: "#52626A", note: "Pure whitespace, Swiss restraint" },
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
  const t = useTranslations("landing");
  const activeTemplate = SHOWCASE_TEMPLATES[activeIndex] ?? SHOWCASE_TEMPLATES[0];
  const detail = TEMPLATE_DETAILS[activeTemplate.id];

  return (
    <div className="civy-auth-dock">
      <div className="space-y-1">
        <p className="civy-auth-showcase-quote">{t("featuresSubtitle")}</p>
        <p className="whitespace-nowrap text-xs font-medium leading-5 text-[#52626A]">
          {activeTemplate.label} · {detail.note}
        </p>
      </div>
      <div
        className="flex flex-nowrap items-center justify-center gap-1"
        role="group"
        aria-label="Choose resume template preview"
      >
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(-1);
          }}
          aria-label="Previous template"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </button>
        {SHOWCASE_TEMPLATES.map((tpl, idx) => {
          const tplDetail = TEMPLATE_DETAILS[tpl.id];
          return (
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
                style={{ backgroundColor: tplDetail.swatch }}
              />
              <span>{tpl.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(1);
          }}
          aria-label="Next template"
        >
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
