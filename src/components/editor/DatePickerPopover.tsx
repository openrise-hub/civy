"use client";

import type React from "react";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { parseDateValue } from "@/lib/resume-helpers";
import { cn } from "@/lib/utils";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

type PickerView =
  | { stage: "year"; year: number }
  | { stage: "month"; year: number }
  | { stage: "day"; year: number; month: number; day: number | null };

function formatPickerOutput(view: PickerView): string {
  const mm = (monthIndex: number): string => String(monthIndex + 1).padStart(2, "0");
  switch (view.stage) {
    case "year":
    case "month":
      return String(view.year);
    case "day":
      if (view.day !== null) {
        return `${String(view.year)}-${mm(view.month)}-${String(view.day).padStart(2, "0")}`;
      }
      return `${String(view.year)}-${mm(view.month)}`;
  }
}

function deriveInitialView(value: string, fallbackYear: number): PickerView {
  const parsed = parseDateValue(value);
  if (!parsed) return { stage: "year", year: fallbackYear };

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return {
      stage: "day",
      year: parsed.getFullYear(),
      month: parsed.getMonth(),
      day: parsed.getDate(),
    };
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    return { stage: "month", year: parsed.getFullYear() };
  }
  return { stage: "year", year: parsed.getFullYear() };
}

function formatDisplayLabel(value: string): string {
  if (!value) return "Pick a date";
  const dt = parseDateValue(value);
  if (!dt) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return format(dt, "MMM d, yyyy");
  if (/^\d{4}-\d{2}$/.test(value)) return format(dt, "MMM yyyy");
  return format(dt, "yyyy");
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
    <div className="mx-auto">
      <div className="flex items-center justify-between mb-1 px-1">
        <button type="button" onClick={onPrevDecade} className="rounded p-0.5 hover:bg-muted transition-colors">
          <ChevronLeftIcon className="size-3" />
        </button>
        <span className="text-xs font-medium text-muted-foreground">
          {decadeStart}-{decadeStart + 9}
        </span>
        <button
          type="button"
          onClick={onNextDecade}
          disabled={decadeStart + 10 > currentYear}
          className="rounded p-0.5 hover:bg-muted transition-colors disabled:opacity-30"
        >
          <ChevronRightIcon className="size-3" />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-0.5">
        {Array.from({ length: 10 }, (_, idx) => decadeStart + idx)
          .filter((year) => year <= currentYear)
          .map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => {
                onSelectYear(year);
              }}
              className={cn(
                "rounded px-1.5 py-1 text-xs transition-colors",
                Number.parseInt(value, 10) === year
                  ? "bg-primary text-primary-foreground hover:bg-primary/80"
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

function PickerBreadcrumbs({
  view,
  onSelectYearStage,
  onSelectMonthStage,
}: {
  view: Exclude<PickerView, { stage: "year" }>;
  onSelectYearStage: () => void;
  onSelectMonthStage: (year: number, month: number) => void;
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-0.5 border-b px-2 py-1.5 text-xs">
      <button type="button" onClick={onSelectYearStage} className="rounded px-1 py-0.5 hover:bg-muted transition-colors">
        {view.year}
      </button>
      {view.stage === "day" ? (
        <>
          <span className="text-muted-foreground">&rsaquo;</span>
          <button
            type="button"
            onClick={() => {
              onSelectMonthStage(view.year, view.month);
            }}
            className="rounded px-1 py-0.5 hover:bg-muted transition-colors"
          >
            {MONTHS[view.month]}
          </button>
        </>
      ) : null}
    </div>
  );
}

function MonthPickerGrid({
  value,
  year,
  parsed,
  onSelectMonth,
}: {
  value: string;
  year: number;
  parsed: Date | null;
  onSelectMonth: (monthIndex: number) => void;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-3 gap-1.5 mx-auto">
      {MONTHS.map((mon, idx) => (
        <button
          key={mon}
          type="button"
          onClick={() => { onSelectMonth(idx); }}
          className={cn(
            "rounded px-3 py-1.5 text-xs transition-colors",
            /^\d{4}-\d{2}$/.test(value) && parsed?.getMonth() === idx && parsed.getFullYear() === year
              ? "bg-primary text-primary-foreground hover:bg-primary/80"
              : "hover:bg-muted",
          )}
        >
          {mon}
        </button>
      ))}
    </div>
  );
}

function buildDayView(date: Date): PickerView {
  return {
    stage: "day",
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

export function DatePickerPopover({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}): React.JSX.Element {
  const currentYear = new Date().getFullYear();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PickerView>({ stage: "year", year: currentYear });
  const [decadeStart, setDecadeStart] = useState(() => Math.floor(currentYear / 10) * 10);

  const parsed = parseDateValue(value);
  const calendarSelected = /^\d{4}-\d{2}-\d{2}$/.test(value) && parsed ? parsed : undefined;

  const handleOpenChange = (isOpen: boolean): void => {
    if (!isOpen) onChange(formatPickerOutput(view));
    else setView(deriveInitialView(value, currentYear));
    setOpen(isOpen);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex h-8 items-center gap-1 rounded-md border border-input px-2 text-xs min-w-[120px]",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="size-3 shrink-0" />
            <span className="truncate">{formatDisplayLabel(value)}</span>
          </button>
        }
      />
      <PopoverPopup align="start" side="bottom" sideOffset={4} className="w-fit p-0">
        {view.stage !== "year" ? (
          <PickerBreadcrumbs
            view={view}
            onSelectYearStage={() => {
              setView({ stage: "year", year: view.year });
              onChange(String(view.year));
            }}
            onSelectMonthStage={(year, month) => {
              setView({ stage: "month", year });
              onChange(`${String(year)}-${String(month + 1).padStart(2, "0")}`);
            }}
          />
        ) : null}

        <div className="p-1.5">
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
            <MonthPickerGrid
              value={value}
              year={view.year}
              parsed={parsed}
              onSelectMonth={(month) => { setView({ stage: "day", year: view.year, month, day: null }); }}
            />
          ) : null}
          {view.stage === "day" ? (
            <Calendar
              mode="single"
              selected={calendarSelected}
              defaultMonth={new Date(view.year, view.month, 1)}
              onSelect={(date) => {
                if (!date) return;
                const nextView = buildDayView(date);
                setView(nextView);
                onChange(formatPickerOutput(nextView));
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
