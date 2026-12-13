"use client";

import type React from "react";
import { Check, Minus } from "lucide-react";
import { useScrollReveal } from "./useScrollReveal";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Build in structured blocks",
    detail: "Add experience, education, skills, links, and metrics without fighting document spacing or page breaks.",
  },
  {
    step: "02",
    title: "Switch layouts & refine with AI",
    detail: "Preview across ATS-friendly templates instantly, reorder sections via drag-and-drop, and sharpen bullets for target roles.",
  },
  {
    step: "03",
    title: "Share a live URL or download PDF",
    detail: "Publish a clean permanent link under civy.live/p/... and export vector A4 or US Letter PDFs anytime.",
  },
] as const;

const COMPARISON_ROWS = [
  {
    dimension: "Switching templates mid-edit",
    legacy: "Manual copy-paste and broken margins",
    civy: "One-click layout swap on identical data",
  },
  {
    dimension: "ATS parser readability",
    legacy: "Text boxes & decorative graphics often break parsers",
    civy: "Semantic typography with clean text ordering",
  },
  {
    dimension: "Updating sent applications",
    legacy: "Re-export and email v2_final_updated.pdf",
    civy: "Live web link reflects updates immediately",
  },
  {
    dimension: "Version snapshots",
    legacy: "Cluttered folders of duplicate files",
    civy: "Built-in version history with 1-click restore",
  },
  {
    dimension: "Multilingual & RTL resumes",
    legacy: "Separate templates per language",
    civy: "9 languages built in, including RTL Arabic",
  },
] as const;

export function WorkflowComparison(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal border-b border-[#E5E3DB] bg-white py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#38474E]">
            <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
            <span>04 / Workflow &amp; Why Switch</span>
          </div>
          <h2
            className="text-3xl font-extrabold tracking-[-0.03em] text-[#0B1215] sm:text-4xl lg:text-[2.75rem]"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            From blank page to{" "}
            <span className="text-[#059669]">interview-ready</span> in three moves.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E5E3DB] bg-[#F7F6F2] md:grid-cols-3 md:divide-x divide-y md:divide-y-0 divide-[#E5E3DB]">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="p-6 sm:p-8">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#059669]">
                Step {item.step}
              </span>
              <h3 className="mt-3 text-xl font-bold tracking-tight text-[#0B1215]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#38474E]">{item.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-[#E5E3DB]">
          <div className="grid grid-cols-1 border-b border-[#E5E3DB] bg-[#F7F6F2] px-5 py-3.5 text-xs font-bold uppercase tracking-[0.08em] text-[#38474E] md:grid-cols-12">
            <div className="md:col-span-4">Capability</div>
            <div className="hidden md:block md:col-span-4">Word / Google Docs / Canva</div>
            <div className="hidden md:block md:col-span-4 text-[#047857]">Civy.live Workbench</div>
          </div>

          <div className="divide-y divide-[#E5E3DB] bg-white">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 gap-2 px-5 py-4 text-sm md:grid-cols-12 md:items-center md:gap-4"
              >
                <div className="font-semibold text-[#0B1215] md:col-span-4">{row.dimension}</div>
                <div className="flex items-start gap-2 text-xs text-[#38474E] md:col-span-4 sm:text-sm">
                  <Minus className="mt-0.5 size-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                  <span>{row.legacy}</span>
                </div>
                <div className="flex items-start gap-2 text-xs font-medium text-[#0B1215] md:col-span-4 sm:text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  <span>{row.civy}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
