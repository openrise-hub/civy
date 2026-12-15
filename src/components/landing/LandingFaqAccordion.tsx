"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  actionHref: string;
  actionLabel: string;
}

const FAQ_DEFS = [
  { id: "free", key: "free", href: "#workbench" },
  { id: "ats", key: "ats", href: "#templates" },
  { id: "switch", key: "switch", href: "#templates" },
  { id: "live-link", key: "liveLink", href: "#capabilities" },
  { id: "cancel", key: "cancel", href: "#pricing" },
] as const;

export const DEFAULT_FAQ_ID: string = FAQ_DEFS[0].id;

export function useFaqItems(): FaqItem[] {
  const t = useTranslations("landing.faq");
  return FAQ_DEFS.map((def) => ({
    id: def.id,
    question: t(`${def.key}Q`),
    answer: t(`${def.key}A`),
    actionHref: def.href,
    actionLabel: t(`${def.key}Action`),
  }));
}

function FaqAccordionItem({
  item,
  open,
  onToggle,
}: {
  item: FaqItem;
  open: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const triggerId = `faq-trigger-${item.id}`;
  const panelId = `faq-panel-${item.id}`;

  return (
    <div
      className={`rounded-xl border transition-colors duration-150 ${
        open ? "border-[#0B1215]/15 bg-[#F7F6F2]" : "border-[#E5E3DB] bg-white"
      }`}
    >
      <h3>
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-start text-sm font-semibold text-[#0B1215] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
        >
          <span>{item.question}</span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
              open ? "rotate-180 text-[#059669]" : "text-[#38474E]"
            }`}
          />
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        data-open={open}
        inert={!open}
        className="civy-faq-panel"
      >
        <div className="civy-faq-panel-inner">
          <div className="space-y-2 px-4 pb-3">
            <p className="text-sm leading-relaxed text-[#38474E]">{item.answer}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-[#E5E3DB] text-sm">
              <a
                href={item.actionHref}
                className="inline-flex min-h-11 items-center font-semibold text-[#059669] hover:text-[#047857]"
              >
                {item.actionLabel}
              </a>
              <a
                href="mailto:hello@civy.live"
                className="inline-flex min-h-11 items-center text-[#38474E] hover:text-[#0B1215] hover:underline"
              >
                hello@civy.live
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FaqAccordion({ items }: { items: FaqItem[] }): React.JSX.Element {
  const [openId, setOpenId] = useState<string | null>(DEFAULT_FAQ_ID);

  return (
    <div className="mt-8 space-y-2.5 md:hidden">
      {items.map((item) => (
        <FaqAccordionItem
          key={item.id}
          item={item}
          open={openId === item.id}
          onToggle={() => { setOpenId((prev) => (prev === item.id ? null : item.id)); }}
        />
      ))}
    </div>
  );
}
