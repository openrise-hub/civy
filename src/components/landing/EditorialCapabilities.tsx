"use client";

import type React from "react";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { layerSrc, layerSrcSet } from "./layer-src";
import { useScrollReveal } from "./useScrollReveal";

interface LanguageSpecimen {
  code: string;
  label: string;
  rtl: boolean;
  experience: string;
  skills: string;
  education: string;
  present: string;
  role: string;
}

const DEFAULT_SPECIMEN: LanguageSpecimen = {
  code: "en",
  label: "English",
  rtl: false,
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  present: "Present",
  role: "Lead Product Designer",
};

const LANGUAGE_SPECIMENS: readonly LanguageSpecimen[] = [
  DEFAULT_SPECIMEN,
  { code: "es", label: "Español", rtl: false, experience: "Experiencia", skills: "Habilidades", education: "Educación", present: "Actualidad", role: "Diseñadora Principal" },
  { code: "fr", label: "Français", rtl: false, experience: "Expérience", skills: "Compétences", education: "Formation", present: "Présent", role: "Designer Produit Senior" },
  { code: "pt", label: "Português", rtl: false, experience: "Experiência", skills: "Competências", education: "Formação", present: "Atual", role: "Designer de Produto" },
  { code: "ar", label: "العربية", rtl: true, experience: "الخبرة المهنية", skills: "المهارات", education: "التعليم", present: "حتى الآن", role: "مهندسة تصميم رئيسية" },
  { code: "zh", label: "中文", rtl: false, experience: "工作经历", skills: "专业技能", education: "教育背景", present: "至今", role: "首席产品设计师" },
  { code: "hi", label: "हिन्दी", rtl: false, experience: "कार्य अनुभव", skills: "कौशल", education: "शिक्षा", present: "वर्तमान", role: "प्रमुख उत्पाद डिज़ाइनर" },
  { code: "ru", label: "Русский", rtl: false, experience: "Опыт работы", skills: "Навыки", education: "Образование", present: "По н.в.", role: "Ведущий дизайнер" },
  { code: "bn", label: "বাংলা", rtl: false, experience: "কর্মঅভিজ্ঞতা", skills: "দক্ষতা", education: "শিক্ষাগত যোগ্যতা", present: "বর্তমান", role: "প্রিন্সিপাল ডিজাইনার" },
];

const VERSION_SNAPSHOTS = [
  { id: "v3", label: "Final", detail: "Quantified outcomes and tailored skills for Principal Architect" },
  { id: "v2", label: "Tailored", detail: "Switched to Executive typography and tightened summary" },
  { id: "v1", label: "Initial draft", detail: "Structured experience blocks imported from baseline CV" },
] as const;

function LiveSyncSpreadCard(): React.JSX.Element {
  const [title, setTitle] = useState("Principal Product Architect");
  const [copied, setCopied] = useState(false);

  const handleCopy = (): void => {
    if (typeof navigator !== "undefined") {
      void navigator.clipboard.writeText("https://civy.live/p/clara-lindqvist");
    }
    setCopied(true);
    window.setTimeout(() => { setCopied(false); }, 1800);
  };

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E5E3DB] bg-[#0B1215]">
      <img
        src={layerSrc("s3-scene.webp")}
        srcSet={layerSrcSet("s3-scene.webp")}
        sizes="(min-width: 1024px) 58vw, 100vw"
        alt=""
        className="h-full w-full object-cover object-left"
      />
      <div className="absolute inset-y-0 right-0 flex w-full items-center justify-end p-4 sm:w-[54%] sm:p-7">
        <div className="w-full max-w-sm rounded-xl bg-white/95 p-5 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DB] pb-3">
            <span className="truncate text-sm font-medium text-[#38474E]">
              civy.live/p/clara
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="civy-press inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#059669] hover:text-[#047857]"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <label className="mt-3 block space-y-1.5" htmlFor="spread-live-title">
            <span className="text-[13px] font-medium text-[#38474E]">Edit public headline</span>
            <input
              id="spread-live-title"
              type="text"
              value={title}
              maxLength={42}
              onChange={(e) => { setTitle(e.target.value); }}
              className="w-full rounded-lg border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-1.5 text-sm font-medium text-[#0B1215] outline-none focus:border-[#0B1215] focus:bg-white"
            />
          </label>

          <p className="mt-3 truncate text-sm font-semibold text-[#0B1215]">
            Clara Lindqvist - <span className="text-[#059669]">{title.trim() || "Product Architect"}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function LiveLinkAndPolishSpread(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();
  const [refined, setRefined] = useState(true);

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
    >
      <div className="lg:col-span-7">
        <LiveSyncSpreadCard />
      </div>

      <div className="space-y-6 lg:col-span-5">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          One link that never goes stale.
        </h2>
        <p className="text-base leading-relaxed text-[#38474E]">
          Static PDFs are outdated the moment you hit send. Update your experience once in Civy and keep every recruiter link synchronized alongside crisp, ATS-readable PDF downloads.
        </p>

        <div className="space-y-3 border-t border-[#E5E3DB] pt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0B1215]">Editorial bullet refinement</span>
            <button
              type="button"
              onClick={() => { setRefined((prev) => !prev); }}
              className="civy-press text-sm font-semibold text-[#059669] hover:text-[#047857]"
            >
              {refined ? "View draft" : "Improve"}
            </button>
          </div>
          <p className="text-sm leading-relaxed text-[#38474E]">
            {refined
              ? "Architected multi-brand design systems across 14 global markets, lifting activation by 38%."
              : "Built design systems for global teams and helped improve the product onboarding experience."}
          </p>
        </div>
      </div>
    </div>
  );
}

function LanguageSelectorBlock({
  activeCode,
  onSelectCode,
  specimen,
}: {
  activeCode: string;
  onSelectCode: (code: string) => void;
  specimen: LanguageSpecimen;
}): React.JSX.Element {
  return (
    <div className="space-y-3 border-t border-[#E5E3DB] pt-5">
      <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-[#E5E3DB] pb-2.5" role="tablist" aria-label="Resume language preview">
        {LANGUAGE_SPECIMENS.map((lang) => (
          <button
            key={lang.code}
            type="button"
            role="tab"
            aria-selected={activeCode === lang.code}
            onClick={() => { onSelectCode(lang.code); }}
            className={`text-sm font-medium transition-colors ${
              activeCode === lang.code
                ? "text-[#0B1215] underline decoration-[#059669] decoration-2 underline-offset-8"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <div
        dir={specimen.rtl ? "rtl" : "ltr"}
        className="rounded-xl bg-white p-4 ring-1 ring-[#E5E3DB]"
      >
        <div className="text-sm font-bold text-[#0B1215]">{specimen.role}</div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-sm text-[#38474E]">
          <span>{specimen.experience} · {specimen.present}</span>
          <span>{specimen.skills}</span>
          <span>{specimen.education}</span>
        </div>
      </div>
    </div>
  );
}

function LanguagesAndArchiveSpread(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();
  const [activeCode, setActiveCode] = useState("en");
  const [activeVersion, setActiveVersion] = useState<string>("v3");

  const specimen =
    LANGUAGE_SPECIMENS.find((item) => item.code === activeCode) ?? DEFAULT_SPECIMEN;
  const snapshot =
    VERSION_SNAPSHOTS.find((item) => item.id === activeVersion) ?? VERSION_SNAPSHOTS[0];

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal grid grid-cols-1 items-center gap-10 border-t border-[#E5E3DB] pt-20 lg:grid-cols-12 lg:gap-14 lg:pt-24"
    >
      <div className="space-y-6 lg:col-span-5">
        <h2
          className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          Nine languages. Every draft preserved.
        </h2>
        <p className="text-base leading-relaxed text-[#38474E]">
          Publish across global markets with localized section labels, automatic right-to-left typography for Arabic, and full version snapshots so you never lose a strong rewrite.
        </p>

        <LanguageSelectorBlock activeCode={activeCode} onSelectCode={setActiveCode} specimen={specimen} />

        <div className="space-y-2 border-t border-[#E5E3DB] pt-4">
          <div className="flex items-center gap-4" role="tablist" aria-label="Version snapshot history">
            {VERSION_SNAPSHOTS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeVersion === item.id}
                onClick={() => { setActiveVersion(item.id); }}
                className={`text-sm font-semibold transition-colors ${
                  activeVersion === item.id
                    ? "text-[#059669]"
                    : "text-[#38474E] hover:text-[#0B1215]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-[#38474E]">{snapshot.detail}</p>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E5E3DB]">
          <img
            src={layerSrc("s4-scene.webp")}
            srcSet={layerSrcSet("s4-scene.webp")}
            sizes="(min-width: 1024px) 58vw, 100vw"
            alt="Archival flat-file drawers holding printed resume portfolios"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </div>
    </div>
  );
}

export function EditorialCapabilities(): React.JSX.Element {
  return (
    <section
      id="capabilities"
      className="mx-auto max-w-7xl space-y-20 border-t border-[#E5E3DB] px-4 py-20 sm:px-6 md:py-28 lg:px-8"
    >
      <LiveLinkAndPolishSpread />
      <LanguagesAndArchiveSpread />
    </section>
  );
}
