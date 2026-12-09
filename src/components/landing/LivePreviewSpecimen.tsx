"use client";

import type React from "react";
import { useState } from "react";
import { ArrowUpDown } from "lucide-react";

type SpecimenStyle = "editorial" | "modern" | "executive";

interface StyleOption {
  id: SpecimenStyle;
  label: string;
}

const STYLE_OPTIONS: readonly StyleOption[] = [
  { id: "editorial", label: "Editorial" },
  { id: "modern", label: "Modern" },
  { id: "executive", label: "Executive" },
];

interface ResumeBlock {
  id: string;
  heading: string;
  role: string;
  org: string;
  detail: string;
}

const INITIAL_BLOCKS: readonly ResumeBlock[] = [
  {
    id: "experience",
    heading: "Experience",
    role: "Lead Product Designer",
    org: "Atelier Nord, Zurich",
    detail: "Led design systems across 14 markets, lifting conversion by 38%.",
  },
  {
    id: "education",
    heading: "Education",
    role: "M.A. Interaction Design",
    org: "ETH Zurich",
    detail: "Focus on typographic hierarchy and editorial publishing tools.",
  },
];

function SpecimenPaper({
  name,
  role,
  styleVariant,
  blocks,
}: {
  name: string;
  role: string;
  styleVariant: SpecimenStyle;
  blocks: readonly ResumeBlock[];
}): React.JSX.Element {
  const isCentered = styleVariant === "executive";
  const isAccentSidebar = styleVariant === "modern";

  return (
    <div
      className="civy-paper-sheet"
      data-variant={styleVariant}
      aria-live="polite"
      aria-label="Live resume preview"
    >
      <div
        className={`pb-3 mb-3 border-b border-[#142f32]/15 ${
          isCentered ? "text-center" : "flex items-baseline justify-between gap-3"
        }`}
      >
        <div>
          <p
            className="text-xl md:text-2xl leading-tight text-[#142f32] tracking-tight"
            style={{ fontFamily: "var(--font-civy-display), Georgia, serif" }}
          >
            {name.trim() || "Clara Lindqvist"}
          </p>
          <p className="text-xs font-medium text-[#4a5d5e] mt-0.5">
            {role.trim() || "Senior Product Designer"}
          </p>
        </div>
        {!isCentered ? (
          <span className="text-[11px] text-[#6d7c7c] shrink-0">Zurich / Remote</span>
        ) : null}
      </div>

      <div className={isAccentSidebar ? "grid grid-cols-[6px_1fr] gap-3" : ""}>
        {isAccentSidebar ? <div className="rounded-full bg-[#142f32]" aria-hidden="true" /> : null}
        <div className="space-y-3">
          {blocks.map((block) => (
            <div key={block.id}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a6f42]">
                {block.heading}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#142f32]">{block.role}</p>
                <p className="text-[11px] text-[#5c6d6e]">{block.org}</p>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#38494b]">{block.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LivePreviewSpecimen(): React.JSX.Element {
  const [fullName, setFullName] = useState("Clara Lindqvist");
  const [jobTitle, setJobTitle] = useState("Senior Product Designer");
  const [styleVariant, setStyleVariant] = useState<SpecimenStyle>("editorial");
  const [reversed, setReversed] = useState(false);

  const orderedBlocks = reversed ? [...INITIAL_BLOCKS].reverse() : INITIAL_BLOCKS;

  return (
    <div className="civy-specimen-shell">
      <div className="civy-specimen-controls">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="civy-specimen-field" htmlFor="preview-full-name">
            <span>Full name</span>
            <input
              id="preview-full-name"
              name="fullName"
              type="text"
              value={fullName}
              maxLength={36}
              onChange={(e) => {
                setFullName(e.target.value);
              }}
              aria-label="Preview full name"
            />
          </label>
          <label className="civy-specimen-field" htmlFor="preview-job-title">
            <span>Role</span>
            <input
              id="preview-job-title"
              name="jobTitle"
              type="text"
              value={jobTitle}
              maxLength={40}
              onChange={(e) => {
                setJobTitle(e.target.value);
              }}
              aria-label="Preview role title"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Resume layout style">
            {STYLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="civy-locale-chip"
                data-active={styleVariant === opt.id}
                onClick={() => {
                  setStyleVariant(opt.id);
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="civy-locale-chip inline-flex items-center gap-1.5"
            onClick={() => {
              setReversed((prev) => !prev);
            }}
          >
            <ArrowUpDown className="size-3.5" aria-hidden="true" />
            <span>Reorder blocks</span>
          </button>
        </div>
      </div>

      <SpecimenPaper
        name={fullName}
        role={jobTitle}
        styleVariant={styleVariant}
        blocks={orderedBlocks}
      />
    </div>
  );
}
