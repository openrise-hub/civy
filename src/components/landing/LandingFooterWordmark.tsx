"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUp, Check } from "lucide-react";

const LEFT_CHARS = ["c", "i", "v", "y"] as const;
const RIGHT_CHARS = ["l", "i", "v", "e"] as const;

export function BackToTopLink(): React.JSX.Element {
  const t = useTranslations("landing.footer");

  return (
    <button
      type="button"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className="group inline-flex items-center gap-1.5 text-sm text-[#96A7AF] transition-colors hover:text-[#F7F6F2]"
    >
      <span>{t("backToTop")}</span>
      <ArrowUp
        className="size-3.5 text-[#059669] transition-transform duration-200 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </button>
  );
}

export function FooterBottomRow(): React.JSX.Element {
  const t = useTranslations("landing.footer");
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
    <div className="mt-8 flex flex-col-reverse items-start justify-between gap-6 border-t border-[#1E2C33] pt-5 sm:mt-10 sm:flex-row sm:items-end">
      <div className="flex flex-wrap items-center gap-3 pb-4 text-sm text-[#96A7AF] sm:pb-6">
        <span>{t("copyright")}</span>
        {copied ? (
          <span
            role="status"
            className="civy-price-pop inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]"
          >
            <Check className="size-3.5" aria-hidden="true" />
            <span>{t("linkCopied")}</span>
          </span>
        ) : null}
      </div>

      <div
        dir="ltr"
        className="flex select-none items-baseline self-end overflow-visible pt-3 pb-4 sm:pb-6"
        style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
      >
        <div className="flex items-baseline">
          {LEFT_CHARS.map((ch) => (
            <span
              key={ch}
              className="inline-block text-[clamp(3.25rem,11vw,8.75rem)] font-black leading-none tracking-[-0.055em] text-[#17252B] transition-[transform,color] duration-200 hover:-translate-y-2 hover:text-[#F7F6F2] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {ch}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopyBrandUrl}
          aria-label={t("copyLinkAria")}
          className={`mx-1.5 inline-block shrink-0 cursor-pointer self-center rounded-[0.18rem] bg-[#059669] transition-transform duration-300 hover:rotate-45 hover:scale-110 active:rotate-90 motion-reduce:transition-none motion-reduce:hover:rotate-0 motion-reduce:hover:scale-100 sm:mx-2.5 ${
            copied ? "rotate-90 scale-110" : ""
          } size-[clamp(0.95rem,2.4vw,1.9rem)]`}
        />

        <div className="flex items-baseline">
          {RIGHT_CHARS.map((ch) => (
            <span
              key={ch}
              className="inline-block text-[clamp(3.25rem,11vw,8.75rem)] font-black leading-none tracking-[-0.055em] text-[#17252B] transition-[transform,color] duration-200 hover:-translate-y-2 hover:text-[#F7F6F2] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {ch}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
