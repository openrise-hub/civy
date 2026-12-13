"use client";

import type React from "react";
import { useState } from "react";
import { Check, Copy, History, RefreshCw, Sparkles } from "lucide-react";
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

const LANGUAGE_SPECIMENS: readonly LanguageSpecimen[] = [
  { code: "EN", label: "English", rtl: false, experience: "Experience", skills: "Skills", education: "Education", present: "Present", role: "Lead Product Designer" },
  { code: "ES", label: "Espanol", rtl: false, experience: "Experiencia", skills: "Habilidades", education: "Educacion", present: "Actualidad", role: "Disenadora Principal" },
  { code: "FR", label: "Francais", rtl: false, experience: "Experience", skills: "Competences", education: "Formation", present: "Present", role: "Designer Produit Senior" },
  { code: "PT", label: "Portugues", rtl: false, experience: "Experiencia", skills: "Competencias", education: "Formacao", present: "Atual", role: "Designer de Produto" },
  { code: "AR", label: "العربية", rtl: true, experience: "الخبرة المهنية", skills: "المهارات", education: "التعليم", present: "حتى الآن", role: "مهندسة تصميم رئيسية" },
  { code: "ZH", label: "中文", rtl: false, experience: "工作经历", skills: "专业技能", education: "教育背景", present: "至今", role: "首席产品设计师" },
  { code: "HI", label: "हिन्दी", rtl: false, experience: "कार्य अनुभव", skills: "कौशल", education: "शिक्षा", present: "वर्तमान", role: "प्रमुख उत्पाद डिज़ाइनर" },
  { code: "RU", label: "Русский", rtl: false, experience: "Опыт работы", skills: "Навыки", education: "Образование", present: "По н.в.", role: "Ведущий дизайнер" },
  { code: "BN", label: "বাংলা", rtl: false, experience: "কর্মঅভিজ্ঞতা", skills: "দক্ষতা", education: "শিক্ষাগত যোগ্যতা", present: "বর্তমান", role: "প্রিন্সিপাল ডিজাইনার" },
];

const VERSION_SNAPSHOTS = [
  { id: "v3", tag: "v3 · Current", note: "Quantified activation +38%, ATS score 94", time: "2m ago" },
  { id: "v2", tag: "v2 · Tailor Staff", note: "Switched to Executive layout, refined summary", time: "Yesterday" },
  { id: "v1", tag: "v1 · Initial Draft", note: "Created baseline resume from Career Blocks", time: "3 days ago" },
] as const;

function AtsRefinementCard(): React.JSX.Element {
  const [refined, setRefined] = useState(true);
  const score = refined ? 94 : 62;
  const keywords = refined
    ? ["Design Systems (+)", "14 Markets (+)", "38% Activation (+)"]
    : ["Generic duties", "Missing metrics"];

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#1E2C33] bg-[#111A1E] p-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#34D399]">
            01 / AI Bullet &amp; ATS Engine
          </span>
          <button
            type="button"
            onClick={() => { setRefined((prev) => !prev); }}
            className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-[#059669]/45 bg-[#059669]/15 px-3 py-1 text-xs font-semibold text-[#34D399] hover:bg-[#059669] hover:text-[#F7F6F2]"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>{refined ? "View draft" : "Refine bullet"}</span>
          </button>
        </div>

        <h3 className="mt-3 text-xl font-bold text-[#F7F6F2]">Turn vague tasks into measurable proof</h3>
        <p className="mt-1.5 text-sm text-[#96A7AF]">
          Compare original drafts against ATS-aligned bullets and surface keyword gaps before applying.
        </p>

        <div className="mt-5 rounded-xl border border-[#1E2C33] bg-[#0B1215] p-4">
          <p className="text-xs leading-relaxed text-[#E5E3DB]">
            {refined
              ? "\"Architected multi-brand design systems across 14 global markets, lifting activation by 38%.\""
              : "\"Responsible for building design systems for global teams and helping with onboarding.\""}
          </p>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="font-mono uppercase tracking-wider text-[#96A7AF]">ATS Match Score</span>
            <span className="font-mono font-bold tabular-nums text-[#34D399]">{score} / 100</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1E2C33]">
            <div
              className="h-full rounded-full bg-[#059669] transition-[width] duration-300 ease-out"
              style={{ width: `${String(score)}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {keywords.map((kw) => (
              <span
                key={kw}
                className="rounded border border-[#1E2C33] bg-[#162228] px-2 py-0.5 font-mono text-[10px] text-[#E5E3DB]"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveLinkSyncCard(): React.JSX.Element {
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
    <div className="flex flex-col justify-between rounded-2xl border border-[#1E2C33] bg-[#111A1E] p-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#34D399]">
            02 / Permanent Web Link
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#96A7AF]">
            <span className="size-2 rounded-full bg-[#059669]" aria-hidden="true" />
            <span>Zero broken PDF attachments</span>
          </span>
        </div>

        <h3 className="mt-3 text-xl font-bold text-[#F7F6F2]">Update once. Every recruiter link updates.</h3>
        <p className="mt-1.5 text-sm text-[#96A7AF]">
          Edit your headline below to watch the public career profile sync immediately without changing the URL.
        </p>

        <div className="mt-5 space-y-3 rounded-xl border border-[#1E2C33] bg-[#0B1215] p-4">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2C33] bg-[#141F24] px-3 py-1.5">
            <span className="truncate font-mono text-xs text-[#E5E3DB]">civy.live/p/clara-lindqvist</span>
            <button
              type="button"
              onClick={handleCopy}
              className="civy-press inline-flex shrink-0 items-center gap-1 rounded bg-[#059669] px-2 py-0.5 text-[11px] font-semibold text-[#F7F6F2]"
            >
              {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <label className="block space-y-1" htmlFor="cap-live-title">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#96A7AF]">
              Edit headline to test live sync
            </span>
            <input
              id="cap-live-title"
              type="text"
              value={title}
              maxLength={44}
              onChange={(e) => { setTitle(e.target.value); }}
              className="w-full rounded-lg border border-[#263740] bg-[#141F24] px-3 py-1.5 text-xs font-medium text-[#F7F6F2] outline-none focus:border-[#059669]"
            />
          </label>

          <div className="flex items-center justify-between border-t border-[#1E2C33] pt-2.5 text-xs">
            <span className="truncate font-semibold text-[#F7F6F2]">
              Clara Lindqvist · <span className="text-[#34D399]">{title || "Product Architect"}</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] text-[#34D399]">Synced</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MultilingualPublishCard(): React.JSX.Element {
  const [activeCode, setActiveCode] = useState("EN");
  const specimen = LANGUAGE_SPECIMENS.find((item) => item.code === activeCode) ?? LANGUAGE_SPECIMENS[0];

  if (!specimen) return <></>;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#1E2C33] bg-[#111A1E] p-6">
      <div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#34D399]">
          03 / Native 9-Language Engine
        </span>
        <h3 className="mt-3 text-xl font-bold text-[#F7F6F2]">Global applications, including RTL Arabic</h3>
        <p className="mt-1.5 text-sm text-[#96A7AF]">
          Click any locale below to preview localized section typography and automatic right-to-left layout direction.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {LANGUAGE_SPECIMENS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => { setActiveCode(lang.code); }}
              className={`civy-press rounded-md border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                activeCode === lang.code
                  ? "border-[#059669] bg-[#059669] text-[#F7F6F2]"
                  : "border-[#1E2C33] bg-[#0B1215] text-[#96A7AF] hover:text-[#F7F6F2]"
              }`}
            >
              {lang.code}
            </button>
          ))}
        </div>

        <div
          dir={specimen.rtl ? "rtl" : "ltr"}
          className="mt-4 rounded-xl border border-[#1E2C33] bg-[#0B1215] p-4 text-xs"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#1E2C33] pb-2">
            <span className="font-bold text-[#F7F6F2]">{specimen.role}</span>
            <span className="font-mono text-[10px] text-[#34D399]">{specimen.label}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-2 font-medium text-[#E5E3DB]">
            <div>
              <div className="text-[10px] text-[#96A7AF]">{specimen.experience}</div>
              <div className="mt-0.5 text-[#34D399]">2022 - {specimen.present}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#96A7AF]">{specimen.skills}</div>
              <div className="mt-0.5">TypeScript</div>
            </div>
            <div>
              <div className="text-[10px] text-[#96A7AF]">{specimen.education}</div>
              <div className="mt-0.5">ETH Zurich</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VersionHistoryCard(): React.JSX.Element {
  const [selectedVersion, setSelectedVersion] = useState<string>("v3");

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#1E2C33] bg-[#111A1E] p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#34D399]">
            04 / History &amp; Safe Recovery
          </span>
          <History className="size-4 text-[#96A7AF]" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-xl font-bold text-[#F7F6F2]">Experiment freely. Restore any draft.</h3>
        <p className="mt-1.5 text-sm text-[#96A7AF]">
          Every edit creates a lightweight snapshot, and deleted resumes rest safely in 3-day trash recovery.
        </p>

        <div className="mt-4 space-y-2">
          {VERSION_SNAPSHOTS.map((snap) => {
            const active = selectedVersion === snap.id;
            return (
              <button
                key={snap.id}
                type="button"
                onClick={() => { setSelectedVersion(snap.id); }}
                className={`civy-press flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                  active
                    ? "border-[#059669] bg-[#059669]/12"
                    : "border-[#1E2C33] bg-[#0B1215] hover:border-[#38474E]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#F7F6F2]">{snap.tag}</span>
                    <span className="font-mono text-[10px] text-[#96A7AF]">{snap.time}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#96A7AF]">{snap.note}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-[#34D399]">
                  <RefreshCw className="size-3" aria-hidden="true" />
                  <span>{active ? "Active" : "Restore"}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CapabilitiesConsole(): React.JSX.Element {
  const { ref, revealed } = useScrollReveal<HTMLElement>();

  return (
    <section
      id="capabilities"
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal bg-[#0B1215] py-20 text-[#F7F6F2] md:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#96A7AF]">
            <span className="civy-fin-tab inline-block h-2 w-6 bg-[#059669]" aria-hidden="true" />
            <span>03 / Interactive Capabilities</span>
          </div>
          <h2
            className="text-3xl font-extrabold tracking-[-0.03em] text-[#F7F6F2] sm:text-4xl lg:text-[2.75rem]"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            Built for people who measure their career{" "}
            <span className="text-[#34D399]">seriously.</span>
          </h2>
          <p className="mt-3 text-base text-[#96A7AF]">
            Test the core mechanics directly below before creating an account.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AtsRefinementCard />
          <LiveLinkSyncCard />
          <MultilingualPublishCard />
          <VersionHistoryCard />
        </div>
      </div>
    </section>
  );
}
