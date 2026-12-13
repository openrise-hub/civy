"use client";

import type React from "react";
import { useScrollReveal } from "./useScrollReveal";

const PROOF_METRICS = [
  {
    code: "01",
    value: "9 Languages",
    detail: "Full UI and resume export localized across English, Spanish, French, Portuguese, Russian, Chinese, Hindi, Bengali, and RTL Arabic.",
  },
  {
    code: "02",
    value: "Zero Reformatting",
    detail: "Career blocks stay semantic underneath, so switching layouts never scrambles margins, dates, or bullet alignments.",
  },
  {
    code: "03",
    value: "Single Source",
    detail: "Update one line and keep your downloadable vector PDF and shareable civy.live web link synchronized automatically.",
  },
] as const;

function getColumnSpacingClass(index: number): string {
  if (index === 0) return "pb-6 md:pb-0 md:pr-8";
  if (index === 1) return "py-6 md:py-0 md:px-8";
  return "pt-6 md:pt-0 md:pl-8";
}

export function EditorialThesis(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal border-y border-[#E5E3DB] bg-white py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p
          className="max-w-5xl text-2xl font-bold tracking-[-0.03em] text-[#0B1215] sm:text-4xl lg:text-[2.85rem] lg:leading-[1.18]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Word docs snap out of alignment. Canvas exports break{" "}
          <span className="inline-flex items-center rounded-md border border-[#E5E3DB] bg-[#F7F6F2] px-2.5 py-0.5 align-middle font-mono text-sm font-bold text-[#0B1215] sm:text-base">
            ATS PARSERS
          </span>{" "}
          and static PDFs go stale the hour you send them. Civy treats your career as structured data
          with{" "}
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#059669]/12 px-2.5 py-0.5 align-middle font-mono text-sm font-bold text-[#047857] sm:text-base">
            <span className="civy-fin-tab inline-block h-2.5 w-3 bg-[#059669]" aria-hidden="true" />
            <span>civy.live/p/you</span>
          </span>{" "}
          and press-grade{" "}
          <span className="inline-flex items-center rounded-md bg-[#0B1215] px-2.5 py-0.5 align-middle font-mono text-sm font-bold text-[#F7F6F2] sm:text-base">
            PDF
          </span>{" "}
          output built in.
        </p>

        <div className="mt-14 grid grid-cols-1 divide-y divide-[#E5E3DB] border-t border-[#E5E3DB] pt-10 md:grid-cols-3 md:divide-x md:divide-y-0 md:pt-12">
          {PROOF_METRICS.map((item, index) => (
            <div key={item.code} className={getColumnSpacingClass(index)}>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
                {item.code}
              </div>
              <h2
                className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#0B1215]"
                style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
              >
                {item.value}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#38474E]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
