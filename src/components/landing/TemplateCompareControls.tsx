"use client";

import type React from "react";
import type { TemplateEntry } from "@/lib/templates/registry";

const COMPARE_PRESETS = [
  { left: "modern", right: "executive", label: "Modern / Executive" },
  { left: "creative", right: "classic", label: "Creative / Classic" },
  { left: "minimal", right: "academic", label: "Minimal / Academic" },
] as const;

function TemplateSideSelect({
  id,
  label,
  value,
  entries,
  description,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  entries: [string, TemplateEntry][];
  description: string | undefined;
  onChange: (next: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-[#E5E3DB]">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => { onChange(e.target.value); }}
        className="w-full rounded-xl border border-white/15 bg-[#0B1215]/90 px-3.5 py-2.5 text-sm font-semibold text-[#F7F6F2] outline-none transition-colors focus:border-[#059669]"
      >
        {entries.map(([key, entry]) => (
          <option key={key} value={key} className="bg-[#0B1215] text-[#F7F6F2]">
            {entry.name}
          </option>
        ))}
      </select>
      {description ? (
        <p className="text-xs leading-relaxed text-[#96A7AF]">{description}</p>
      ) : null}
    </div>
  );
}

export function ComparisonControlsPanel({
  entries,
  leftTemplate,
  rightTemplate,
  onSelectLeft,
  onSelectRight,
}: {
  entries: [string, TemplateEntry][];
  leftTemplate: string;
  rightTemplate: string;
  onSelectLeft: (next: string) => void;
  onSelectRight: (next: string) => void;
}): React.JSX.Element {
  const leftEntry = entries.find(([key]) => key === leftTemplate)?.[1];
  const rightEntry = entries.find(([key]) => key === rightTemplate)?.[1];

  return (
    <div className="space-y-6 rounded-2xl border border-white/12 bg-[#111B1F]/90 p-5 backdrop-blur-md sm:p-6">
      <div className="space-y-4">
        <TemplateSideSelect
          id="compare-left-template"
          label="Left sheet"
          value={leftTemplate}
          entries={entries}
          description={leftEntry?.description}
          onChange={onSelectLeft}
        />
        <TemplateSideSelect
          id="compare-right-template"
          label="Right sheet"
          value={rightTemplate}
          entries={entries}
          description={rightEntry?.description}
          onChange={onSelectRight}
        />
      </div>

      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <span className="block text-[13px] font-medium text-[#E5E3DB]">Quick pairs</span>
        <div className="flex flex-wrap gap-2">
          {COMPARE_PRESETS.map((pair) => {
            const active = leftTemplate === pair.left && rightTemplate === pair.right;
            return (
              <button
                key={pair.label}
                type="button"
                onClick={() => {
                  onSelectLeft(pair.left);
                  onSelectRight(pair.right);
                }}
                className={`civy-press rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#059669] bg-[#059669]/20 text-[#F7F6F2]"
                    : "border-white/12 bg-white/5 text-[#E5E3DB] hover:border-white/25 hover:text-[#F7F6F2]"
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-[#96A7AF]">
        Drag across the sheet or focus it and press left/right arrows to compare typography, margins, and visual density.
      </p>
    </div>
  );
}
