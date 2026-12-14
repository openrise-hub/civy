import type React from "react";

const ROW_ONE = [
  "Vector PDF Export",
  "Permanent Web Link",
  "Multilingual & RTL",
  "ATS Reading Order",
  "Custom Folders",
] as const;

const ROW_TWO = [
  "Zero Manual Formatting",
  "Version Snapshots",
  "PDF & YAML Import",
  "Press-Grade Templates",
  "Zero Watermarks",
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
  return (
    <div
      aria-hidden="true"
      className="civy-marquee-band select-none overflow-hidden border-y border-[#E5E3DB] bg-transparent py-5 sm:py-6"
    >
      <div className="overflow-hidden">
        <div className="civy-marquee-track-left flex w-max items-center">
          <MarqueeLine items={ROW_ONE} />
          <MarqueeLine items={ROW_ONE} />
        </div>
      </div>

      <div className="mt-2.5 overflow-hidden">
        <div className="civy-marquee-track-right flex w-max items-center">
          <MarqueeLine items={ROW_TWO} muted />
          <MarqueeLine items={ROW_TWO} muted />
        </div>
      </div>
    </div>
  );
}
