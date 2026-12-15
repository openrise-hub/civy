"use client";

import type React from "react";
import { useTranslations } from "next-intl";

const ROW_ONE_KEYS = [
  "vectorPdf",
  "permanentLink",
  "multilingualRtl",
  "atsOrder",
  "customFolders",
] as const;

const ROW_TWO_KEYS = [
  "zeroFormatting",
  "versionSnapshots",
  "pdfYamlImport",
  "pressTemplates",
  "zeroWatermarks",
] as const;

function MarqueeLine({
  items,
  muted,
}: {
  items: readonly string[];
  muted?: boolean;
}): React.JSX.Element {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6 whitespace-nowrap">
      {items.map((label) => (
        <span key={label} className="inline-flex items-center gap-6">
          <span
            dir="auto"
            className={`text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl ${
              muted ? "text-[#C6C2B6]" : "text-[#0B1215]"
            }`}
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            {label}
          </span>
          <span
            aria-hidden="true"
            className="inline-block size-2 shrink-0 bg-[#059669]"
          />
        </span>
      ))}
    </div>
  );
}

export function ScrollDisciplineBand(): React.JSX.Element {
  const t = useTranslations("landing.discipline");
  const rowOne = ROW_ONE_KEYS.map((key) => t(key));
  const rowTwo = ROW_TWO_KEYS.map((key) => t(key));

  return (
    <div
      aria-hidden="true"
      dir="ltr"
      className="civy-marquee-band select-none overflow-hidden border-y border-[#E5E3DB] bg-transparent py-5 sm:py-6"
    >
      <div className="overflow-hidden">
        <div className="civy-marquee-track-left flex w-max items-center">
          <MarqueeLine items={rowOne} />
          <MarqueeLine items={rowOne} />
        </div>
      </div>

      <div className="mt-2.5 overflow-hidden">
        <div className="civy-marquee-track-right flex w-max items-center">
          <MarqueeLine items={rowTwo} muted />
          <MarqueeLine items={rowTwo} muted />
        </div>
      </div>
    </div>
  );
}
