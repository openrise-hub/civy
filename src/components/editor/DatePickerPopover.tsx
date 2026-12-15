"use client";

import type React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { parseDateValue } from "@/lib/resume-helpers";
import { cn } from "@/lib/utils";

function getLocalizedMonths(locale: string): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { month: "short" });
  return Array.from({ length: 12 }, (_, idx) => formatter.format(new Date(2024, idx, 15)));
}

type PickerView =
  | { stage: "year"; year: number }
  | { stage: "month"; year: number }
  | { stage: "day"; year: number; month: number; day: number | null };

function formatMonthValue(year: number, monthIndex: number): string {
  return `${String(year)}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function formatDayValue(year: number, monthIndex: number, day: number): string {
  return `${formatMonthValue(year, monthIndex)}-${String(day).padStart(2, "0")}`;
}

function deriveInitialView(value: string, fallbackYear: number): PickerView {
  const parsed = parseDateValue(value);
  if (!parsed) return { stage: "year", year: fallbackYear };
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { stage: "day", year: parsed.getFullYear(), month: parsed.getMonth(), day: parsed.getDate() };
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    return { stage: "month", year: parsed.getFullYear() };
  }
  return { stage: "year", year: parsed.getFullYear() };
}

function formatDisplayLabel(value: string, locale: string, fallback: string): string {
  if (!value) return fallback;
  const dt = parseDateValue(value);
  if (!dt) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(dt);
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short" }).format(dt);
  }
  return new Intl.DateTimeFormat(locale, { year: "numeric" }).format(dt);
}

function YearPickerGrid({
  value,
  currentYear,
  decadeStart,
  onPrevDecade,
  onNextDecade,
  onSelectYear,
}: {
  value: string;
  currentYear: number;
  decadeStart: number;
  onPrevDecade: () => void;
  onNextDecade: () => void;
  onSelectYear: (year: number) => void;
}): React.JSX.Element {
  return (
    <div className="mx-auto min-w-[200px]">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <button type="button" onClick={onPrevDecade} className="rounded p-1 hover:bg-muted transition-colors">
          <ChevronLeftIcon className="size-3.5 rtl:rotate-180" />
        </button>
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {decadeStart}-{decadeStart + 9}
        </span>
        <button
          type="button"
          onClick={onNextDecade}
          disabled={decadeStart + 10 > currentYear + 5}
          className="rounded p-1 hover:bg-muted transition-colors disabled:opacity-30"
        >
          <ChevronRightIcon className="size-3.5 rtl:rotate-180" />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 12 }, (_, idx) => decadeStart + idx)
          .filter((year) => year <= currentYear + 5)
          .map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => { onSelectYear(year); }}
              className={cn(
                "rounded px-2 py-1.5 text-xs tabular-nums transition-colors",
                Number.parseInt(value, 10) === year
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted",
              )}
            >
              {year}
            </button>
          ))}
      </div>
    </div>
  );
}

function MonthPickerGrid({
  value,
  year,
  parsed,
  months,
  useYearOnlyLabel,
  onSelectMonth,
  onYearOnly,
}: {
  value: string;
  year: number;
  parsed: Date | null;
  months: string[];
  useYearOnlyLabel: string;
  onSelectMonth: (monthIndex: number) => void;
  onYearOnly: () => void;
}): React.JSX.Element {
  return (
    <div className="space-y-2 min-w-[200px]">
      <div className="grid grid-cols-3 gap-1">
        {months.map((mon, idx) => (
          <button
            key={mon}
            type="button"
            onClick={() => { onSelectMonth(idx); }}
            className={cn(
              "rounded px-3 py-1.5 text-xs transition-colors",
              /^\d{4}-\d{2}/.test(value) && parsed?.getMonth() === idx && parsed.getFullYear() === year
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            {mon}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-1.5">
        <button
          type="button"
          onClick={onYearOnly}
          className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          {useYearOnlyLabel}
        </button>
      </div>
    </div>
  );
}

function DatePickerHeader({
  view,
  hasValue,
  months,
  selectYearLabel,
  clearLabel,
  onSelectYearStage,
  onSelectMonthStage,
  onClear,
}: {
  view: PickerView;
  hasValue: boolean;
  months: string[];
  selectYearLabel: string;
  clearLabel: string;
  onSelectYearStage: () => void;
  onSelectMonthStage: () => void;
  onClear: () => void;
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between border-b border-border px-2.5 py-1.5 text-xs">
      <div className="flex items-center gap-1">
        {view.stage !== "year" ? (
          <button type="button" onClick={onSelectYearStage} className="rounded px-1.5 py-0.5 font-medium hover:bg-muted transition-colors">
            {view.year}
          </button>
        ) : (
          <span className="px-1 font-medium text-muted-foreground">{selectYearLabel}</span>
        )}
        {view.stage === "day" ? (
          <button type="button" onClick={onSelectMonthStage} className="rounded px-1.5 py-0.5 hover:bg-muted transition-colors">
            {months[view.month]}
          </button>
        ) : null}
      </div>
      {hasValue ? (
        <button type="button" onClick={onClear} className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:text-destructive transition-colors">
          <XIcon className="size-3" />
          {clearLabel}
        </button>
      ) : null}
    </div>
  );
}

function DatePickerTriggerButton({
  value,
  locale,
  pickDateLabel,
}: {
  value: string;
  locale: string;
  pickDateLabel: string;
}): React.JSX.Element {
  return (
    <PopoverTrigger
      render={
        <button
          type="button"
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs min-w-[124px] hover:bg-muted/40 transition-colors",
            !value && "text-muted-foreground",
          )}
        >
          <CalendarIcon className="size-3 shrink-0" />
          <span className="truncate flex-1 text-start">{formatDisplayLabel(value, locale, pickDateLabel)}</span>
        </button>
      }
    />
  );
}

export function DatePickerPopover({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor.datePicker");
  const locale = useLocale();
  const months = getLocalizedMonths(locale);
  const currentYear = new Date().getFullYear();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PickerView>({ stage: "year", year: currentYear });
  const [decadeStart, setDecadeStart] = useState(() => Math.floor(currentYear / 10) * 10);

  const parsed = parseDateValue(value);
  const calendarSelected = /^\d{4}-\d{2}-\d{2}$/.test(value) && parsed ? parsed : undefined;

  const handleOpenChange = (isOpen: boolean): void => {
    if (isOpen) {
      const nextView = deriveInitialView(value, currentYear);
      setView(nextView);
      setDecadeStart(Math.floor(nextView.year / 10) * 10);
    }
    setOpen(isOpen);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <DatePickerTriggerButton value={value} locale={locale} pickDateLabel={t("pickDate")} />
      <PopoverPopup align="start" side="bottom" sideOffset={4} className="w-fit p-0">
        <DatePickerHeader
          view={view}
          hasValue={Boolean(value)}
          months={months}
          selectYearLabel={t("selectYear")}
          clearLabel={t("clear")}
          onSelectYearStage={() => { setView({ stage: "year", year: view.year }); }}
          onSelectMonthStage={() => { setView({ stage: "month", year: view.year }); }}
          onClear={() => { onChange(""); setOpen(false); }}
        />
        <div className="p-2">
          {view.stage === "year" ? (
            <YearPickerGrid
              value={value}
              currentYear={currentYear}
              decadeStart={decadeStart}
              onPrevDecade={() => { setDecadeStart((start) => start - 10); }}
              onNextDecade={() => { setDecadeStart((start) => Math.min(start + 10, currentYear)); }}
              onSelectYear={(year) => { setView({ stage: "month", year }); }}
            />
          ) : null}
          {view.stage === "month" ? (
            <div className="space-y-2">
              <MonthPickerGrid
                value={value}
                year={view.year}
                parsed={parsed}
                months={months}
                useYearOnlyLabel={t("useYearOnly", { year: view.year })}
                onSelectMonth={(month) => { onChange(formatMonthValue(view.year, month)); setOpen(false); }}
                onYearOnly={() => { onChange(String(view.year)); setOpen(false); }}
              />
              <button
                type="button"
                onClick={() => { setView({ stage: "day", year: view.year, month: parsed?.getMonth() ?? 0, day: null }); }}
                className="w-full text-center text-[11px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {t("pickExactDay")}
              </button>
            </div>
          ) : null}
          {view.stage === "day" ? (
            <Calendar
              mode="single"
              selected={calendarSelected}
              defaultMonth={new Date(view.year, view.month, 1)}
              onSelect={(date) => {
                if (!date) return;
                onChange(formatDayValue(date.getFullYear(), date.getMonth(), date.getDate()));
                setOpen(false);
              }}
              captionLayout="dropdown"
              className="rounded-md"
            />
          ) : null}
        </div>
      </PopoverPopup>
    </Popover>
  );
}
