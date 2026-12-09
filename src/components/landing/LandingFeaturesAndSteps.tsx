"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Globe,
  History,
  LayoutTemplate,
  Link as LinkIcon,
  Play,
  Trash2,
  Zap,
} from "lucide-react";

type DemoStep = 1 | 2 | 3;

const FEATURES = [
  { icon: Play, titleKey: "featurePreviewTitle", descKey: "featurePreviewDesc", pro: false },
  { icon: LayoutTemplate, titleKey: "featureBlocksTitle", descKey: "featureBlocksDesc", pro: false },
  { icon: Globe, titleKey: "featureLanguagesTitle", descKey: "featureLanguagesDesc", pro: false },
  { icon: LinkIcon, titleKey: "featureShareTitle", descKey: "featureShareDesc", pro: false },
  { icon: History, titleKey: "featureHistoryTitle", descKey: "featureHistoryDesc", pro: true },
  { icon: Trash2, titleKey: "featureTrashTitle", descKey: "featureTrashDesc", pro: false },
] as const;

const STEP_LABELS: Record<DemoStep, string> = {
  1: "howDemoStepTemplate",
  2: "howDemoStepFill",
  3: "howDemoStepExport",
};

const HOW_STEPS: { step: DemoStep; titleKey: string; descKey: string; accent?: boolean }[] = [
  { step: 1, titleKey: "howStep1Title", descKey: "howStep1Desc" },
  { step: 2, titleKey: "howStep2Title", descKey: "howStep2Desc" },
  { step: 3, titleKey: "howStep3Title", descKey: "howStep3Desc", accent: true },
];

function getStepBadgeClass(isActive: boolean, accent?: boolean): string {
  if (!isActive) return "bg-gray-200 text-gray-500";
  return accent
    ? "bg-[var(--landing-accent)] text-[var(--landing-brand)]"
    : "bg-[var(--landing-brand)] text-white";
}

function SelectOverlay({ label }: { label: string }): React.JSX.Element {
  return (
    <div className="absolute inset-0 bg-[var(--landing-brand)]/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
      <span className="bg-white text-[var(--landing-brand)] text-xs font-bold px-3 py-1.5 rounded-full shadow-sm transform translate-y-2 group-hover:translate-y-0 transition-all">
        {label}
      </span>
    </div>
  );
}

function TemplateStepDemo({
  selectedTemplate,
  onSelect,
  selectLabel,
}: {
  selectedTemplate: 1 | 2;
  onSelect: (id: 1 | 2) => void;
  selectLabel: string;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-4 h-full animate-in fade-in slide-in-from-right-4 duration-500">
      <div
        className={`bg-white rounded-xl h-52 p-4 relative cursor-pointer shadow-md group overflow-hidden flex flex-col ${
          selectedTemplate === 1 ? "border-2 border-[var(--landing-brand)]" : "border-2 border-gray-200"
        }`}
        onClick={() => {
          onSelect(1);
        }}
      >
        {selectedTemplate === 1 ? (
          <div className="absolute top-2 right-2 bg-[var(--landing-brand)] text-white rounded-full p-1 z-10">
            <CheckCircle2 size={14} />
          </div>
        ) : null}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex-shrink-0 shadow-sm" />
          <div>
            <div className="w-16 h-2 bg-[var(--landing-brand)] rounded mb-1.5" />
            <div className="w-10 h-1.5 bg-[var(--landing-muted)] rounded" />
          </div>
        </div>
        <div className="space-y-4 flex-1">
          <div>
            <div className="w-12 h-1.5 bg-[var(--landing-brand)]/50 rounded mb-2" />
            <div className="w-full h-1 bg-gray-100 rounded mb-1.5" />
            <div className="w-5/6 h-1 bg-gray-100 rounded" />
          </div>
          <div>
            <div className="w-12 h-1.5 bg-[var(--landing-brand)]/50 rounded mb-2" />
            <div className="w-full h-1 bg-gray-100 rounded mb-1.5" />
            <div className="w-4/5 h-1 bg-gray-100 rounded" />
          </div>
        </div>
        {selectedTemplate !== 1 ? <SelectOverlay label={selectLabel} /> : null}
      </div>

      <div
        className={`bg-white rounded-xl h-52 p-0 relative cursor-pointer shadow-sm hover:shadow-md transition-shadow group overflow-hidden flex flex-col ${
          selectedTemplate === 2 ? "border-2 border-[var(--landing-brand)]" : "border border-gray-200"
        }`}
        onClick={() => {
          onSelect(2);
        }}
      >
        {selectedTemplate === 2 ? (
          <div className="absolute top-2 right-2 bg-[var(--landing-brand)] text-white rounded-full p-1 z-10">
            <CheckCircle2 size={14} />
          </div>
        ) : null}
        <div className="bg-[var(--landing-brand)] p-4 h-14 flex items-end shadow-sm">
          <div className="w-16 h-2 bg-white rounded mb-1" />
        </div>
        <div className="p-3 flex gap-3 flex-1">
          <div className="w-1/3 space-y-2 border-r border-gray-100 pr-2">
            <div className="w-full h-1 bg-gray-200 rounded" />
            <div className="w-4/5 h-1 bg-gray-200 rounded" />
            <div className="w-full h-1 bg-gray-200 rounded" />
          </div>
          <div className="w-2/3 space-y-3">
            <div>
              <div className="w-12 h-1 bg-[var(--landing-muted)] rounded mb-1.5" />
              <div className="w-full h-1 bg-gray-100 rounded mb-1.5" />
              <div className="w-5/6 h-1 bg-gray-100 rounded mb-1.5" />
              <div className="w-full h-1 bg-gray-100 rounded" />
            </div>
            <div>
              <div className="w-12 h-1 bg-[var(--landing-muted)] rounded mb-1.5" />
              <div className="w-full h-1 bg-gray-100 rounded mb-1.5" />
              <div className="w-full h-1 bg-gray-100 rounded" />
            </div>
          </div>
        </div>
        {selectedTemplate !== 2 ? <SelectOverlay label={selectLabel} /> : null}
      </div>
    </div>
  );
}

function DemoStepContent({
  activeStep,
  selectedTemplate,
  onSelectTemplate,
}: {
  activeStep: DemoStep;
  selectedTemplate: 1 | 2;
  onSelectTemplate: (id: 1 | 2) => void;
}): React.JSX.Element {
  const t = useTranslations("landing");

  if (activeStep === 1) {
    return (
      <TemplateStepDemo
        selectedTemplate={selectedTemplate}
        onSelect={onSelectTemplate}
        selectLabel={t("howDemoSelect")}
      />
    );
  }

  if (activeStep === 2) {
    return (
      <div className="h-full flex flex-col gap-3 animate-in fade-in slide-in-from-right-4 duration-500">
        <div className="flex gap-3">
          <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              {t("howDemoFirstName")}
            </div>
            <div className="w-3/4 h-3 bg-gray-300 rounded" />
          </div>
          <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              {t("howDemoLastName")}
            </div>
            <div className="w-1/2 h-3 bg-gray-300 rounded" />
          </div>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            {t("howDemoJobTitle")}
          </div>
          <div className="w-1/3 h-3 bg-gray-300 rounded" />
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex-1">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
            {t("howDemoSummary")}
          </div>
          <div className="space-y-2">
            <div className="w-full h-2 bg-gray-200 rounded" />
            <div className="w-full h-2 bg-gray-200 rounded" />
            <div className="w-4/5 h-2 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="w-20 h-20 bg-[var(--landing-accent)] rounded-full flex items-center justify-center text-[var(--landing-brand)] mb-6 shadow-sm border border-[#c5f0a4]">
        <CheckCircle2 size={40} />
      </div>
      <h3 className="text-2xl font-bold text-[var(--landing-brand)] mb-2">{t("howDemoReady")}</h3>
      <p className="text-gray-500 text-sm max-w-[250px] mx-auto mb-6">{t("howDemoReadyDesc")}</p>
      <div className="flex gap-3">
        <div className="px-4 py-2 bg-gray-100 text-[var(--landing-brand)] text-sm font-bold rounded-lg border border-gray-200 flex items-center gap-2 cursor-pointer hover:bg-gray-200 transition-colors">
          <LinkIcon size={16} /> {t("howDemoCopyLink")}
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-[var(--landing-brand)] text-white text-sm font-bold rounded-lg flex items-center gap-2 cursor-pointer hover:bg-[var(--landing-brand-hover)] transition-colors"
        >
          {t("howDemoDownload")}
        </Link>
      </div>
    </div>
  );
}

function FeaturesGridSection(): React.JSX.Element {
  const t = useTranslations("landing");
  return (
    <section id="features" className="bg-[var(--landing-brand)] pt-32 pb-24 px-6">
      <div className="max-w-6xl mx-auto text-center mb-16">
        <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4">{t("featuresTitle")}</h2>
        <p className="text-lg text-white/70 max-w-2xl mx-auto">{t("featuresSubtitle")}</p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.titleKey}
              className="bg-white/5 border border-white/10 rounded-3xl p-8 hover:bg-white/10 transition-colors group cursor-pointer"
            >
              <div className="flex justify-between items-start mb-6">
                <Icon className={`w-8 h-8 ${feature.pro ? "text-yellow-500" : "text-[var(--landing-accent)]"}`} />
                <div className="flex items-center gap-2">
                  {feature.pro ? (
                    <span className="text-[10px] uppercase font-bold text-yellow-500 tracking-wider bg-yellow-500/10 px-2 py-1 rounded">
                      Pro
                    </span>
                  ) : null}
                  <ArrowUpRight className="w-5 h-5 text-white/30 group-hover:text-[var(--landing-accent)] transition-colors" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{t(feature.titleKey)}</h3>
              <p className="text-white/60 text-sm leading-relaxed">{t(feature.descKey)}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function LandingFeaturesAndSteps(): React.JSX.Element {
  const t = useTranslations("landing");
  const [activeStep, setActiveStep] = useState<DemoStep>(1);
  const [selectedTemplate, setSelectedTemplate] = useState<1 | 2>(1);

  const cycleStep = (): void => {
    const nextStep: Record<DemoStep, DemoStep> = { 1: 2, 2: 3, 3: 1 };
    setActiveStep((prev) => nextStep[prev]);
  };

  return (
    <>
      <FeaturesGridSection />

      <section id="how-it-works" className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--landing-accent)]/30 text-[var(--landing-brand)] text-sm font-bold mb-6">
              <Zap size={16} /> {t("howTitle")}
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold text-[var(--landing-brand)] mb-6 leading-tight">
              {t("howHeading")}
            </h2>
            <p className="text-[var(--landing-muted)] text-lg mb-10">{t("howSubtitle")}</p>

            <div className="space-y-8">
              {HOW_STEPS.map((item) => {
                const isActive = activeStep === item.step;
                return (
                  <div
                    key={item.step}
                    className={`flex gap-4 cursor-pointer transition-opacity duration-300 ${
                      isActive ? "opacity-100" : "opacity-40 hover:opacity-70"
                    }`}
                    onClick={() => {
                      setActiveStep(item.step);
                    }}
                  >
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg transition-colors ${getStepBadgeClass(isActive, item.accent)}`}
                    >
                      {item.step}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[var(--landing-brand)] mb-2">
                        {t(item.titleKey)}
                      </h3>
                      <p className="text-[var(--landing-muted)]">{t(item.descKey)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex-1 w-full bg-[var(--landing-bg)] rounded-[40px] p-8 border border-gray-100 shadow-2xl relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-[var(--landing-accent)]/20 to-transparent rounded-[40px]" />
            <div className="relative z-10 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 h-[420px] flex flex-col">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="font-bold text-[var(--landing-brand)]">
                  {t(STEP_LABELS[activeStep])}
                </div>
                <div className="text-xs font-bold text-gray-400">
                  {t("howDemoStepCounter", { step: activeStep, total: 3 })}
                </div>
              </div>

              <div className="flex-1 overflow-hidden">
                <DemoStepContent
                  activeStep={activeStep}
                  selectedTemplate={selectedTemplate}
                  onSelectTemplate={setSelectedTemplate}
                />
              </div>

              <button
                type="button"
                onClick={cycleStep}
                className="w-full mt-6 py-3 bg-[var(--landing-brand)] text-white font-bold rounded-xl flex justify-center items-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                {activeStep === 3 ? t("howDemoStartOver") : t("howDemoContinue")}
                {activeStep !== 3 ? <ArrowUpRight size={18} /> : null}
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
