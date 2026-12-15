"use client";

import type React from "react";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import type { Resume } from "@/types/resume";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import { templateRegistry, type TemplateEntry } from "@/lib/templates/registry";
import { buildShowcaseResume, type ShowcasePersonaPreset, type ShowcaseSectionLabels } from "./demo-resume-data";
import { ScaledRealResume } from "./ScaledRealResume";

export function getLandingTemplateEntries(): [string, TemplateEntry][] {
  return Object.entries(templateRegistry).filter(([id]) => id !== "dark");
}

export function buildPersonaResume(
  persona: ShowcasePersonaPreset,
  templateId: string,
  labels?: ShowcaseSectionLabels,
): Resume {
  return buildShowcaseResume(
    {
      fullName: persona.fullName,
      jobTitle: persona.jobTitle,
      experienceBullet: persona.bulletA1,
      template: templateId,
      reversedSections: false,
      email: persona.email,
      labels,
    },
    persona.id,
  );
}

export function TemplateSpecimenGallery({
  persona,
}: {
  persona: ShowcasePersonaPreset;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const tTpl = useTranslations("templates");
  const tHero = useTranslations("landing.hero.sections");
  const entries = useMemo(() => getLandingTemplateEntries(), []);
  const sectionLabels = useMemo<ShowcaseSectionLabels>(
    () => ({
      experience: tHero("experience"),
      skills: tHero("skills"),
      coreCraft: tHero("coreCraft"),
      leadership: tHero("leadership"),
      education: tHero("education"),
    }),
    [tHero],
  );

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(([id]) => {
        const resume = buildPersonaResume(persona, id, sectionLabels);
        const displayName = tTpl(`names.${id}`);
        return (
          <div
            key={id}
            className="civy-card-lift group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-white text-[#0B1215]"
          >
            <div className="civy-desk-surface relative h-[300px] overflow-hidden border-b border-[#E5E3DB] px-5 pt-5 sm:h-[325px]">
              <div className="civy-specimen-glide overflow-hidden bg-white shadow-[0_14px_34px_-14px_rgba(11,18,21,0.28)] ring-1 ring-black/8">
                <ScaledRealResume resume={resume} cropRatio={1} />
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <h3 className="text-lg font-bold text-[#0B1215]">{displayName}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#38474E]">
                  {tTpl(`descriptions.${id}`)}
                </p>
              </div>
              <StudioTransitionLink
                href="/dashboard"
                className="civy-press mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-2.5 text-sm font-semibold text-[#0B1215] transition-colors hover:border-[#0B1215] hover:bg-[#0B1215] hover:text-[#F7F6F2]"
              >
                <span>{t("useTemplate", { name: displayName })}</span>
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
              </StudioTransitionLink>
            </div>
          </div>
        );
      })}
    </div>
  );
}
