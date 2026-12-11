"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Resume } from "@/types/resume";
import {
  buildShowcaseResume,
  SHOWCASE_DEFAULTS,
  SHOWCASE_TEMPLATES,
} from "@/components/landing/demo-resume-data";
import { ScaledRealResume } from "@/components/landing/ScaledRealResume";
import { layerSrc, layerSrcSet } from "@/components/landing/layer-src";

type ShowcaseTemplateOption = (typeof SHOWCASE_TEMPLATES)[number];

interface LoginStudioShowcaseProps {
  liveName: string;
  liveEmail: string;
}

type CardSlot = "center" | "left" | "right" | "hidden";

function resolveDeckSlot(index: number, activeIndex: number, total: number): CardSlot {
  if (index === activeIndex) return "center";
  const leftIndex = (activeIndex - 1 + total) % total;
  const rightIndex = (activeIndex + 1) % total;
  if (index === leftIndex) return "left";
  if (index === rightIndex) return "right";
  return "hidden";
}

function inferNameFromEmail(email: string): string {
  const localPart = email.split("@")[0]?.trim() ?? "";
  if (localPart.length < 2) return "";
  const words = localPart
    .split(/[._-]+/)
    .map((part) => part.replace(/\d+/g, "").trim())
    .filter((part) => part.length > 0)
    .slice(0, 3);
  if (words.length === 0) return "";
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function useShowcasePointerParallax(
  containerRef: React.RefObject<HTMLElement | null>,
  backdropRef: React.RefObject<HTMLImageElement | null>,
  deckRef: React.RefObject<HTMLDivElement | null>,
): void {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const disabled =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (disabled) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (e: PointerEvent): void => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onLeave = (): void => {
      tx = 0;
      ty = 0;
    };

    const tick = (): void => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      if (backdropRef.current) {
        backdropRef.current.style.transform = `translate3d(${(-cx * 1.4).toFixed(2)}%, ${(-cy * 1.1).toFixed(2)}%, 0) scale(1.04)`;
      }
      if (deckRef.current) {
        deckRef.current.style.transform = `translate3d(${(cx * 10).toFixed(2)}px, ${(cy * 7).toFixed(2)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [backdropRef, containerRef, deckRef]);
}

interface DeckEntry {
  tpl: ShowcaseTemplateOption;
  resume: Resume;
}

function ShowcaseDeck({
  deckRef,
  entries,
  activeIndex,
  onSelect,
}: {
  deckRef: React.RefObject<HTMLDivElement | null>;
  entries: DeckEntry[];
  activeIndex: number;
  onSelect: (idx: number) => void;
}): React.JSX.Element {
  return (
    <div className="civy-auth-deck-stage">
      <div ref={deckRef} className="civy-auth-deck">
        {entries.map(({ tpl, resume }, idx) => {
          const slot = resolveDeckSlot(idx, activeIndex, entries.length);
          const isSide = slot === "left" || slot === "right";
          return (
            <div
              key={tpl.id}
              className="civy-deck-card"
              data-slot={slot}
              role={isSide ? "button" : undefined}
              tabIndex={isSide ? 0 : undefined}
              aria-label={isSide ? `Preview ${tpl.label} template` : undefined}
              onClick={() => {
                if (isSide) onSelect(idx);
              }}
              onKeyDown={(e) => {
                if (!isSide) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(idx);
                }
              }}
            >
              <ScaledRealResume resume={resume} cropRatio={0.86} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ShowcaseControls({
  activeIndex,
  onSelect,
  onStep,
}: {
  activeIndex: number;
  onSelect: (idx: number) => void;
  onStep: (delta: number) => void;
}): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <div className="civy-auth-showcase-footer">
      <div className="h-1.5 w-14 bg-[#059669] civy-fin-tab" aria-hidden="true" />
      <p className="civy-auth-showcase-quote">{t("featuresSubtitle")}</p>
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        role="group"
        aria-label="Choose resume template preview"
      >
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(-1);
          }}
          aria-label="Previous template"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </button>
        {SHOWCASE_TEMPLATES.map((tpl, idx) => (
          <button
            key={tpl.id}
            type="button"
            className="civy-auth-pill"
            data-active={idx === activeIndex}
            onClick={() => {
              onSelect(idx);
            }}
          >
            {tpl.label}
          </button>
        ))}
        <button
          type="button"
          className="civy-auth-pill inline-flex items-center justify-center px-2.5"
          onClick={() => {
            onStep(1);
          }}
          aria-label="Next template"
        >
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ShowcaseHeader({
  inferredName,
  autoCycle,
  onToggleAuto,
}: {
  inferredName: string;
  autoCycle: boolean;
  onToggleAuto: () => void;
}): React.JSX.Element {
  return (
    <div className="relative z-10 flex items-center justify-between gap-4">
      <span className="text-sm font-medium text-[#E5E3DB]">
        {inferredName ? inferredName : ""}
      </span>
      <button
        type="button"
        className="civy-auth-pill inline-flex items-center gap-1.5"
        onClick={onToggleAuto}
        aria-label={autoCycle ? "Pause template rotation" : "Play template rotation"}
      >
        {autoCycle ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
        <span>{autoCycle ? "Pause" : "Auto"}</span>
      </button>
    </div>
  );
}

function useTemplateAutoCycle(
  autoCycle: boolean,
  setAutoCycle: React.Dispatch<React.SetStateAction<boolean>>,
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>,
): void {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => {
        setAutoCycle(false);
      }, 0);
      return () => {
        window.clearTimeout(id);
      };
    }
    if (!autoCycle) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_TEMPLATES.length);
    }, 4200);
    return () => {
      window.clearInterval(id);
    };
  }, [autoCycle, setActiveIndex, setAutoCycle]);
}

export function LoginStudioShowcase({
  liveName,
  liveEmail,
}: LoginStudioShowcaseProps): React.JSX.Element {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const containerRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLImageElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);

  useShowcasePointerParallax(containerRef, backdropRef, deckRef);
  useTemplateAutoCycle(autoCycle, setAutoCycle, setActiveIndex);

  const trimmedEmail = liveEmail.trim();
  const inferredName = liveName.trim() || inferNameFromEmail(trimmedEmail);
  const displayName = inferredName || SHOWCASE_DEFAULTS.fullName;

  const entries = useMemo<DeckEntry[]>(
    () =>
      SHOWCASE_TEMPLATES.map((tpl) => ({
        tpl,
        resume: buildShowcaseResume({
          fullName: displayName,
          jobTitle: SHOWCASE_DEFAULTS.jobTitle,
          experienceBullet: SHOWCASE_DEFAULTS.polishedBullet,
          template: tpl.id,
          reversedSections: false,
          email: trimmedEmail,
        }),
      })),
    [displayName, trimmedEmail],
  );

  const handleSelect = (idx: number): void => {
    setAutoCycle(false);
    setActiveIndex(idx);
  };

  const handleStep = (delta: number): void => {
    setAutoCycle(false);
    setActiveIndex(
      (prev) => (prev + delta + SHOWCASE_TEMPLATES.length) % SHOWCASE_TEMPLATES.length,
    );
  };

  return (
    <section
      ref={containerRef}
      className="civy-auth-showcase"
      aria-label="Live Civy resume gallery"
    >
      <img
        ref={backdropRef}
        src={layerSrc("s1-scene.webp")}
        srcSet={layerSrcSet("s1-scene.webp")}
        sizes="(min-width: 1024px) 60vw, 1px"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-auth-backdrop-img"
      />
      <div className="civy-auth-backdrop-scrim" aria-hidden="true" />

      <ShowcaseHeader
        inferredName={inferredName}
        autoCycle={autoCycle}
        onToggleAuto={() => {
          setAutoCycle((prev) => !prev);
        }}
      />

      <ShowcaseDeck
        deckRef={deckRef}
        entries={entries}
        activeIndex={activeIndex}
        onSelect={handleSelect}
      />

      <ShowcaseControls
        activeIndex={activeIndex}
        onSelect={handleSelect}
        onStep={handleStep}
      />
    </section>
  );
}
