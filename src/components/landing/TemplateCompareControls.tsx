"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight, ArrowRight, Grid2x2 } from "lucide-react";
import { StudioTransitionLink } from "@/components/navigation/StudioTransitionProvider";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TemplateEntry } from "@/lib/templates/registry";
import {
  PHONE_COMPARE_TEMPLATE_IDS,
  SHOWCASE_PERSONAS,
  type ShowcasePersonaPreset,
} from "./demo-resume-data";

const COMPARE_PRESETS = [
  { left: "carbon", right: "executive", key: "modernExecutive" },
  { left: "creative", right: "classic", key: "creativeClassic" },
  { left: "minimal", right: "academic", key: "minimalAcademic" },
] as const;

function ToolbarPersonaTabs({
  personaId,
  onSelectPersona,
}: {
  personaId: ShowcasePersonaPreset["id"];
  onSelectPersona: (id: ShowcasePersonaPreset["id"]) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const tPersonas = useTranslations("landing.hero.personas");

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EDEAE1] p-1 max-md:hidden"
      role="tablist"
      aria-label={t("personaTabAria")}
    >
      {SHOWCASE_PERSONAS.map((persona) => {
        const active = personaId === persona.id;
        return (
          <button
            key={persona.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => { onSelectPersona(persona.id); }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-white text-[#0B1215] shadow-2xs"
                : "text-[#38474E] hover:text-[#0B1215]"
            }`}
          >
            {tPersonas(persona.id)}
          </button>
        );
      })}
    </div>
  );
}

export function ProofingToolbar({
  personaId,
  leftTemplate,
  rightTemplate,
  showGuides,
  onSelectPersona,
  onSelectPair,
  onSwapSides,
  onToggleGuides,
}: {
  personaId: ShowcasePersonaPreset["id"];
  leftTemplate: string;
  rightTemplate: string;
  showGuides: boolean;
  onSelectPersona: (id: ShowcasePersonaPreset["id"]) => void;
  onSelectPair: (left: string, right: string) => void;
  onSwapSides: () => void;
  onToggleGuides: () => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DB] bg-[#F7F6F2] px-4 py-3 sm:px-5">
      <ToolbarPersonaTabs personaId={personaId} onSelectPersona={onSelectPersona} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="hidden items-center gap-1.5 md:flex">
          {COMPARE_PRESETS.map((pair) => {
            const active = leftTemplate === pair.left && rightTemplate === pair.right;
            return (
              <button
                key={pair.key}
                type="button"
                onClick={() => { onSelectPair(pair.left, pair.right); }}
                className={`civy-press rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#0B1215] bg-[#0B1215] text-[#F7F6F2]"
                    : "border-[#E5E3DB] bg-white text-[#38474E] hover:border-[#0B1215] hover:text-[#0B1215]"
                }`}
              >
                {t(`presets.${pair.key}`)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSwapSides}
          aria-label={t("swapAria")}
          className="civy-press inline-flex items-center gap-1.5 rounded-lg border border-[#E5E3DB] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1215] transition-colors hover:border-[#0B1215]"
        >
          <ArrowLeftRight className="size-3.5 text-[#059669]" aria-hidden="true" />
          <span>{t("swap")}</span>
        </button>

        <button
          type="button"
          aria-pressed={showGuides}
          onClick={onToggleGuides}
          className={`civy-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
            showGuides
              ? "border-[#059669] bg-[#059669] text-[#F7F6F2]"
              : "border-[#E5E3DB] bg-white text-[#38474E] hover:border-[#0B1215] hover:text-[#0B1215]"
          }`}
        >
          <Grid2x2 className="size-3.5" aria-hidden="true" />
          <span>{t("printGrid")}</span>
        </button>
      </div>
    </div>
  );
}

function TemplateSpecBox({
  entry,
}: {
  entry: TemplateEntry;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");
  const tTpl = useTranslations("templates");
  const displayName = tTpl(`names.${entry.id}`);

  return (
    <div className="mt-4 rounded-xl border border-[#E5E3DB] bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-[#059669]">
        <span>{entry.config.typography.fontFamily.name}</span>
        <span>
          {entry.config.typography.fontSize.body} · {entry.config.page.size.toUpperCase()}
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#38474E]">
        {tTpl(`descriptions.${entry.id}`)}
      </p>
      <StudioTransitionLink
        href="/dashboard"
        className="civy-press mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5E3DB] bg-[#F7F6F2] px-3 py-2 text-xs font-semibold text-[#0B1215] transition-colors hover:border-[#0B1215] hover:bg-[#0B1215] hover:text-[#F7F6F2]"
      >
        <span>{t("useTemplate", { name: displayName })}</span>
        <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
      </StudioTransitionLink>
    </div>
  );
}

export function TemplateRailColumn({
  sideLabel,
  entries,
  selectedId,
  onSelect,
}: {
  sideLabel: string;
  entries: [string, TemplateEntry][];
  selectedId: string;
  onSelect: (nextId: string) => void;
}): React.JSX.Element {
  const tTpl = useTranslations("templates.names");
  const selectedEntry = entries.find(([key]) => key === selectedId)?.[1] ?? entries[0]?.[1];

  return (
    <div className="flex h-full flex-col justify-between bg-[#F7F6F2] p-4 sm:p-5">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#38474E]">{sideLabel}</span>
          {selectedEntry ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1215]">
              <span
                aria-hidden="true"
                className="size-2 rounded-[2px]"
                style={{ backgroundColor: selectedEntry.config.colors.name }}
              />
              <span>{tTpl(selectedEntry.id)}</span>
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={sideLabel}>
          {entries.map(([key, entry]) => {
            const active = key === selectedId;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => { onSelect(key); }}
                className={`civy-press flex items-center gap-2 rounded-lg border px-2.5 py-2 text-start text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#0B1215] bg-[#0B1215] text-[#F7F6F2]"
                    : "border-[#E5E3DB] bg-white text-[#0B1215] hover:border-[#0B1215]/40"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: entry.config.colors.name }}
                />
                <span className="truncate">{tTpl(key)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedEntry ? <TemplateSpecBox entry={selectedEntry} /> : null}
    </div>
  );
}

function buildPhoneOptions(entries: [string, TemplateEntry][], selectedId: string): string[] {
  const available = new Set(entries.map(([key]) => key));
  const options: string[] = PHONE_COMPARE_TEMPLATE_IDS.filter((id) => available.has(id));
  if (!options.includes(selectedId) && available.has(selectedId)) options.push(selectedId);
  return options;
}

function PhoneSheetSelect({
  id,
  label,
  entries,
  selectedId,
  onSelect,
}: {
  id: string;
  label: string;
  entries: [string, TemplateEntry][];
  selectedId: string;
  onSelect: (nextId: string) => void;
}): React.JSX.Element {
  const tTpl = useTranslations("templates.names");
  const options = buildPhoneOptions(entries, selectedId);
  const accent = entries.find(([key]) => key === selectedId)?.[1].config.colors.name ?? "#0B1215";

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-[#38474E]">
        {label}
      </label>
      <Select
        value={selectedId}
        onValueChange={(next: string | null) => {
          if (next) onSelect(next);
        }}
        modal={false}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          className="h-11 min-w-0 w-full justify-between rounded-lg border-[#E5E3DB] bg-white px-2.5 text-sm font-semibold text-[#0B1215] shadow-none"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: accent }}
            />
            <SelectValue className="truncate">{tTpl(selectedId)}</SelectValue>
          </span>
        </SelectTrigger>
        <SelectPopup>
          {options.map((optionId) => {
            const optionAccent =
              entries.find(([key]) => key === optionId)?.[1].config.colors.name ?? "#0B1215";
            return (
              <SelectItem key={optionId} value={optionId}>
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: optionAccent }}
                  />
                  <span>{tTpl(optionId)}</span>
                </span>
              </SelectItem>
            );
          })}
        </SelectPopup>
      </Select>
    </div>
  );
}

export function PhoneSheetSelectors({
  entries,
  leftTemplate,
  rightTemplate,
  onSelectLeft,
  onSelectRight,
}: {
  entries: [string, TemplateEntry][];
  leftTemplate: string;
  rightTemplate: string;
  onSelectLeft: (nextId: string) => void;
  onSelectRight: (nextId: string) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.showcase");

  return (
    <div className="grid grid-cols-2 gap-3 border-b border-[#E5E3DB] bg-[#F7F6F2] p-4 md:hidden">
      <PhoneSheetSelect
        id="compare-left-sheet"
        label={t("leftSheet")}
        entries={entries}
        selectedId={leftTemplate}
        onSelect={onSelectLeft}
      />
      <PhoneSheetSelect
        id="compare-right-sheet"
        label={t("rightSheet")}
        entries={entries}
        selectedId={rightTemplate}
        onSelect={onSelectRight}
      />
    </div>
  );
}
