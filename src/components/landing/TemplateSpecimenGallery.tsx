"use client";

import type React from "react";
import { useMemo } from "react";
import type { Resume } from "@/types/resume";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { templateRegistry } from "@/lib/templates/registry";
import { buildShowcaseResume, type ShowcasePersonaPreset } from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";

export function buildPersonaResume(persona: ShowcasePersonaPreset, templateId: string): Resume {
  return buildShowcaseResume(
    {
      fullName: persona.fullName,
      jobTitle: persona.jobTitle,
      experienceBullet: persona.bulletA1,
      template: templateId,
      reversedSections: false,
      email: persona.email,
    },
    persona.id,
  );
}

export function TemplateSpecimenGallery({
  persona,
}: {
  persona: ShowcasePersonaPreset;
}): React.JSX.Element {
  const entries = useMemo(() => Object.entries(templateRegistry), []);

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(([id, entry]) => {
        const resume = buildPersonaResume(persona, id);
        return (
          <div
            key={id}
            className="civy-card-lift flex flex-col overflow-hidden rounded-2xl border border-[#E5E3DB] bg-white"
          >
            <div className="civy-desk-surface border-b border-[#E5E3DB] p-5">
              <div className="overflow-hidden shadow-md ring-1 ring-black/8">
                <ScaledRealResume resume={resume} cropRatio={0.62} />
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <h3 className="text-lg font-bold text-[#0B1215]">{entry.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#38474E] line-clamp-2">
                  {entry.description}
                </p>
              </div>
              <StudioTransitionLink
                href="/dashboard"
                className="civy-press mt-4 inline-flex w-full items-center justify-center rounded-lg border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-2 text-sm font-semibold text-[#0B1215] transition-colors hover:border-[#0B1215] hover:bg-[#0B1215] hover:text-[#F7F6F2]"
              >
                Use {entry.name}
              </StudioTransitionLink>
            </div>
          </div>
        );
      })}
    </div>
  );
}
