"use client";

import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const WHISPER_KEYS = ["note1", "note2", "note3"] as const;

function markClass(active: boolean): string {
  const tone = active
    ? "text-[#059669]"
    : "text-[#38474E]/30 group-hover:text-[#38474E]/60";
  return `size-4 transition-colors duration-200 ${tone}`;
}

function DraftingMarksRow({ activeMarkIndex }: { activeMarkIndex: number }): React.JSX.Element {
  return (
    <>
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={markClass(activeMarkIndex === 0)}>
        <path
          d="M9 2.5L13.5 9.5L11 15.5H7L4.5 9.5L9 2.5Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path d="M9 2.5V8.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <circle cx="9" cy="9.5" r="0.9" fill="currentColor" />
      </svg>

      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={markClass(activeMarkIndex === 1)}>
        <path
          d="M4.5 2.5H10.5L13.5 5.5V15.5H4.5V2.5Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M10.5 2.5V5.5H13.5M6.75 8.75H11.25M6.75 11.75H10"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>

      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={markClass(activeMarkIndex === 2)}>
        <circle cx="9" cy="9" r="3.75" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M9 2.5V5M9 13V15.5M2.5 9H5M13 9H15.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </>
  );
}

export function PressroomColophonArt(): React.JSX.Element {
  const t = useTranslations("auth.colophon");
  const [pulseCount, setPulseCount] = useState(0);
  const [noteVisible, setNoteVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerEasterEgg = (): void => {
    setPulseCount((prev) => prev + 1);
    setNoteVisible(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setNoteVisible(false);
    }, 2200);
  };

  const noteKey = WHISPER_KEYS[(Math.max(pulseCount, 1) - 1) % WHISPER_KEYS.length] ?? "note1";
  const note = t(noteKey);
  const activeMarkIndex = noteVisible ? (pulseCount - 1) % 3 : -1;

  return (
    <div className="relative inline-flex items-center">
      {noteVisible ? (
        <span
          aria-live="polite"
          className="pointer-events-none absolute -top-6 start-0 whitespace-nowrap text-[11px] font-medium text-[#52626A] transition-opacity duration-200"
        >
          {note}
        </span>
      ) : null}

      <button
        type="button"
        onClick={triggerEasterEgg}
        aria-label={t("aria")}
        className="group inline-flex min-h-[28px] cursor-pointer items-center gap-3 border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#059669]"
      >
        <DraftingMarksRow activeMarkIndex={activeMarkIndex} />
      </button>
    </div>
  );
}
