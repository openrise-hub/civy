"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

interface LanguageSpecimen {
  code: string;
  label: string;
  rtl: boolean;
  experience: string;
  skills: string;
  education: string;
  present: string;
  role: string;
  sampleLine: string;
}

const DEFAULT_SPECIMEN: LanguageSpecimen = {
  code: "en",
  label: "English",
  rtl: false,
  experience: "Experience",
  skills: "Skills",
  education: "Education",
  present: "Present",
  role: "Principal Product Architect",
  sampleLine: "Led multi-brand design systems across 14 global markets.",
};

const LANGUAGE_SPECIMENS: readonly LanguageSpecimen[] = [
  DEFAULT_SPECIMEN,
  {
    code: "es",
    label: "Español",
    rtl: false,
    experience: "Experiencia",
    skills: "Habilidades",
    education: "Educación",
    present: "Actualidad",
    role: "Arquitecta Principal de Producto",
    sampleLine: "Lideró sistemas de diseño en 14 mercados internacionales.",
  },
  {
    code: "fr",
    label: "Français",
    rtl: false,
    experience: "Expérience",
    skills: "Compétences",
    education: "Formation",
    present: "Présent",
    role: "Directrice Produit Senior",
    sampleLine: "Structuré des systèmes de design sur 14 marchés mondiaux.",
  },
  {
    code: "pt",
    label: "Português",
    rtl: false,
    experience: "Experiência",
    skills: "Competências",
    education: "Formação",
    present: "Atual",
    role: "Arquiteta Principal de Produto",
    sampleLine: "Conduziu sistemas de design em 14 mercados globais.",
  },
  {
    code: "ar",
    label: "العربية",
    rtl: true,
    experience: "الخبرة المهنية",
    skills: "المهارات",
    education: "التعليم",
    present: "حتى الآن",
    role: "مهندسة منتجات رئيسية",
    sampleLine: "قيادة أنظمة التصميم عبر 14 سوقاً عالمياً مع محاذاة يمين إلى يسار تلقائية.",
  },
  {
    code: "zh",
    label: "中文",
    rtl: false,
    experience: "工作经历",
    skills: "专业技能",
    education: "教育背景",
    present: "至今",
    role: "首席产品架构师",
    sampleLine: "主导跨 14 个国际市场的多品牌设计系统架构。",
  },
  {
    code: "hi",
    label: "हिन्दी",
    rtl: false,
    experience: "कार्य अनुभव",
    skills: "कौशल",
    education: "शिक्षा",
    present: "वर्तमान",
    role: "प्रमुख उत्पाद वास्तुकार",
    sampleLine: "14 वैश्विक बाजारों में मल्टी-ब्रांड डिज़ाइन सिस्टम का नेतृत्व किया।",
  },
  {
    code: "ru",
    label: "Русский",
    rtl: false,
    experience: "Опыт работы",
    skills: "Навыки",
    education: "Образование",
    present: "По н.в.",
    role: "Ведущий архитектор продуктов",
    sampleLine: "Руководство дизайн-системами на 14 международных рынках.",
  },
  {
    code: "bn",
    label: "বাংলা",
    rtl: false,
    experience: "কর্মঅভিজ্ঞতা",
    skills: "দক্ষতা",
    education: "শিক্ষাগত যোগ্যতা",
    present: "বর্তমান",
    role: "প্রিন্সিপাল প্রোডাক্ট আর্কিটেক্ট",
    sampleLine: "১৪টি আন্তর্জাতিক বাজারে মাল্টি-ব্র্যান্ড ডিজাইন সিস্টেম পরিচালনা।",
  },
];

export function CapabilityLocaleCard(): React.JSX.Element {
  const t = useTranslations("landing.capabilities");
  const locale = useLocale();
  const [activeCode, setActiveCode] = useState(() =>
    LANGUAGE_SPECIMENS.some((item) => item.code === locale) ? locale : "en",
  );
  const specimen =
    LANGUAGE_SPECIMENS.find((item) => item.code === activeCode) ?? DEFAULT_SPECIMEN;

  return (
    <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E5E3DB] bg-white p-6 sm:p-8 lg:col-span-7">
      <div className="space-y-4">
        <h3
          className="text-2xl font-extrabold tracking-[-0.03em] text-[#0B1215]"
          style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
        >
          {t("localeHeading")}
        </h3>
        <p className="text-sm leading-relaxed text-[#38474E]">
          {t("localeSubtitle")}
        </p>

        <div
          className="flex flex-wrap gap-x-4 gap-y-2 border-b border-[#E5E3DB] pb-3"
          role="tablist"
          aria-label={t("localeAria")}
        >
          {LANGUAGE_SPECIMENS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              role="tab"
              aria-selected={activeCode === lang.code}
              onClick={() => { setActiveCode(lang.code); }}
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
      </div>

      <div
        key={specimen.code}
        dir={specimen.rtl ? "rtl" : "ltr"}
        className="civy-price-pop rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E3DB] pb-3">
          <span className="text-base font-bold text-[#0B1215]">{specimen.role}</span>
          <span className="text-xs font-semibold text-[#059669]">
            {specimen.experience} · {specimen.present}
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#38474E]">{specimen.sampleLine}</p>
        <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-[#0B1215]">
          <span>{specimen.skills}</span>
          <span>{specimen.education}</span>
        </div>
      </div>
    </div>
  );
}
