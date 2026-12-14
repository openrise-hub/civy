"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import type { Resume } from "@/types/resume";
import {
  buildShowcaseResume,
  SHOWCASE_DEFAULTS,
  SHOWCASE_PERSONAS,
  SHOWCASE_TEMPLATES,
  type ShowcasePersonaPreset,
} from "@/components/landing/demo-resume-data";
import { ScaledRealResume } from "@/components/landing/ScaledRealResume";
import { layerSrc, layerSrcSet } from "@/components/landing/layer-src";
import { isUnsafeOrProfane, resolveShowcasePersonName } from "@/lib/auth/email-name-detector";
import { useShowcasePointerParallax } from "./use-showcase-parallax";
import { ShowcaseControlsDock } from "./ShowcaseControlsDock";

type ShowcaseTemplateOption = (typeof SHOWCASE_TEMPLATES)[number];
type PersonaId = ShowcasePersonaPreset["id"];

interface LoginStudioShowcaseProps {
  activeTab: "signin" | "signup";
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

interface DeckEntry {
  tpl: ShowcaseTemplateOption;
  resume: Resume;
}

function resolvePersonaCopy(personaId: PersonaId): {
  fullName: string;
  jobTitle: string;
  bullet: string;
} {
  const persona = SHOWCASE_PERSONAS.find((p) => p.id === personaId);
  if (!persona) {
    return {
      fullName: SHOWCASE_DEFAULTS.fullName,
      jobTitle: SHOWCASE_DEFAULTS.jobTitle,
      bullet: SHOWCASE_DEFAULTS.polishedBullet,
    };
  }
  return {
    fullName: persona.fullName,
    jobTitle: persona.jobTitle,
    bullet: persona.bulletA1,
  };
}

function buildShowcaseDeckEntries(params: {
  personaId: PersonaId;
  detectedFullName: string | null;
  dismissedName: string | null;
  liveEmail: string;
}): DeckEntry[] {
  const copy = resolvePersonaCopy(params.personaId);
  const personalizedName =
    params.detectedFullName && params.dismissedName !== params.detectedFullName
      ? params.detectedFullName
      : null;
  const trimmedEmail = params.liveEmail.trim();
  const safeEmail =
    personalizedName && trimmedEmail.length > 0 && !isUnsafeOrProfane(trimmedEmail)
      ? trimmedEmail
      : undefined;

  return SHOWCASE_TEMPLATES.map((tpl) => ({
    tpl,
    resume: buildShowcaseResume(
      {
        fullName: personalizedName ?? copy.fullName,
        jobTitle: copy.jobTitle,
        experienceBullet: copy.bullet,
        template: tpl.id,
        reversedSections: false,
        ...(safeEmail ? { email: safeEmail } : {}),
      },
      params.personaId,
    ),
  }));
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

function ShowcaseHeader({
  personaId,
  onPersonaChange,
  autoCycle,
  onToggleAuto,
}: {
  personaId: PersonaId;
  onPersonaChange: (id: PersonaId) => void;
  autoCycle: boolean;
  onToggleAuto: () => void;
}): React.JSX.Element {
  return (
    <div className="relative z-10 flex items-center justify-between gap-2">
      <div
        className="inline-flex items-center gap-1 rounded-full border border-[#E5E3DB] bg-white/90 p-1 shadow-xs backdrop-blur-md"
        role="group"
        aria-label="Switch sample role"
      >
        {SHOWCASE_PERSONAS.map((persona) => (
          <button
            key={persona.id}
            type="button"
            onClick={() => {
              onPersonaChange(persona.id);
            }}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              persona.id === personaId
                ? "bg-[#0B1215] text-[#F7F6F2]"
                : "text-[#52626A] hover:text-[#0B1215]"
            }`}
          >
            {persona.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="civy-auth-pill inline-flex shrink-0 items-center gap-1.5 bg-white/90 backdrop-blur-md"
        onClick={onToggleAuto}
        aria-label={autoCycle ? "Pause template rotation" : "Play template rotation"}
      >
        {autoCycle ? <Pause className="size-3" aria-hidden="true" /> : <Play className="size-3" aria-hidden="true" />}
        <span>{autoCycle ? "Pause" : "Auto"}</span>
      </button>
    </div>
  );
}

function LiveProofBadge({
  detectedFullName,
  onDismissPersonalized,
}: {
  detectedFullName: string | null;
  onDismissPersonalized: () => void;
}): React.JSX.Element | null {
  if (!detectedFullName) return null;
  return (
    <div className="pointer-events-auto absolute top-[5.25rem] left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[#E5E3DB] bg-white/95 px-3 py-1 text-xs font-semibold text-[#0B1215] shadow-xs backdrop-blur-md">
      <span className="size-2 shrink-0 bg-[#059669]" aria-hidden="true" />
      <span>Live proof · {detectedFullName}</span>
      <button
        type="button"
        onClick={onDismissPersonalized}
        aria-label="Reset live proof name to sample persona"
        className="inline-flex size-4 items-center justify-center rounded-full text-[#52626A] transition-colors hover:bg-[#F7F6F2] hover:text-[#0B1215]"
      >
        <X className="size-3" aria-hidden="true" />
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
  activeTab,
  liveName,
  liveEmail,
}: LoginStudioShowcaseProps): React.JSX.Element {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);
  const [personaId, setPersonaId] = useState<PersonaId>("architect");
  const [dismissedName, setDismissedName] = useState<string | null>(null);

  const containerRef = useRef<HTMLElement | null>(null);
  const backdropRef = useRef<HTMLImageElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);

  useShowcasePointerParallax(containerRef, backdropRef, deckRef);
  useTemplateAutoCycle(autoCycle, setAutoCycle, setActiveIndex);

  const detectedPerson = useMemo(
    () => resolveShowcasePersonName({ activeTab, displayName: liveName, email: liveEmail }),
    [activeTab, liveName, liveEmail],
  );
  const detectedFullName = detectedPerson?.fullName ?? null;
  const visibleBadgeName =
    detectedFullName !== null && dismissedName !== detectedFullName ? detectedFullName : null;

  const entries = useMemo(
    () => buildShowcaseDeckEntries({ personaId, detectedFullName, dismissedName, liveEmail }),
    [detectedFullName, dismissedName, liveEmail, personaId],
  );

  return (
    <section ref={containerRef} className="civy-auth-showcase" aria-label="Live Civy resume gallery">
      <img
        ref={backdropRef}
        src={layerSrc("s3-scene.webp")}
        srcSet={layerSrcSet("s3-scene.webp")}
        sizes="(min-width: 1024px) 56vw, 1px"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="civy-auth-backdrop-img"
      />
      <div className="civy-auth-backdrop-scrim" aria-hidden="true" />

      <ShowcaseHeader
        personaId={personaId}
        onPersonaChange={setPersonaId}
        autoCycle={autoCycle}
        onToggleAuto={() => {
          setAutoCycle((prev) => !prev);
        }}
      />

      <LiveProofBadge
        detectedFullName={visibleBadgeName}
        onDismissPersonalized={() => {
          setDismissedName(detectedFullName);
        }}
      />

      <ShowcaseDeck
        deckRef={deckRef}
        entries={entries}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          setAutoCycle(false);
          setActiveIndex(idx);
        }}
      />

      <ShowcaseControlsDock
        activeIndex={activeIndex}
        onSelect={(idx) => {
          setAutoCycle(false);
          setActiveIndex(idx);
        }}
        onStep={(delta) => {
          setAutoCycle(false);
          setActiveIndex((prev) => (prev + delta + SHOWCASE_TEMPLATES.length) % SHOWCASE_TEMPLATES.length);
        }}
      />
    </section>
  );
}
