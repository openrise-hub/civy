"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check } from "lucide-react";

const LEFT_CHARS = ["c", "i", "v", "y"] as const;
const RIGHT_CHARS = ["l", "i", "v", "e"] as const;

export function BackToTopButton(): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className="civy-press group inline-flex items-center gap-2 rounded-full border border-[#1E2C33] bg-[#101C1F] px-3.5 py-1.5 text-xs font-medium text-[#E5E3DB] transition-colors hover:border-[#059669] hover:text-[#F7F6F2]"
    >
      <span>Back to top</span>
      <ArrowUp
        className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </button>
  );
}

export function MonumentalFooterWordmark(): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyBrandUrl = (): void => {
    void navigator.clipboard.writeText("https://civy.live").catch(() => undefined);
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2600);
  };

  return (
    <div className="mt-10 overflow-hidden border-t border-[#1E2C33] pt-6">
      <div className="mb-3 flex min-h-6 items-center justify-between gap-4 text-xs">
        <span className="text-[#96A7AF]">
          Structured career publishing, built for web and print.
        </span>
        {copied ? (
          <span
            role="status"
            className="civy-price-pop inline-flex items-center gap-1.5 font-medium text-[#34D399]"
          >
            <Check className="size-3.5" aria-hidden="true" />
            <span>Link copied. Go land the interview.</span>
          </span>
        ) : (
          <span className="hidden text-[#96A7AF]/75 sm:inline">
            Click the emerald mark to copy civy.live
          </span>
        )}
      </div>

      <div
        className="flex w-full select-none items-baseline justify-between px-1 -mb-3 sm:-mb-5"
        style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
      >
        <div className="flex items-baseline">
          {LEFT_CHARS.map((ch) => (
            <span
              key={ch}
              className="inline-block text-[clamp(3.75rem,17vw,13.5rem)] font-black leading-[0.82] tracking-[-0.055em] text-[#17252B] transition-all duration-200 hover:-translate-y-2 hover:text-[#F7F6F2]"
            >
              {ch}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopyBrandUrl}
          aria-label="Copy civy.live link"
          className={`inline-block shrink-0 cursor-pointer rounded-[0.2rem] bg-[#059669] transition-all duration-300 hover:rotate-45 hover:scale-110 active:rotate-90 ${
            copied ? "rotate-90 bg-[#34D399]" : ""
          } size-[clamp(1.25rem,3.6vw,3rem)] self-center`}
        />

        <div className="flex items-baseline">
          {RIGHT_CHARS.map((ch) => (
            <span
              key={ch}
              className="inline-block text-[clamp(3.75rem,17vw,13.5rem)] font-black leading-[0.82] tracking-[-0.055em] text-[#17252B] transition-all duration-200 hover:-translate-y-2 hover:text-[#F7F6F2]"
            >
              {ch}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
