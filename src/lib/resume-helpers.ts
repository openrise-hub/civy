import { isValid, parse } from "date-fns";
import type {
  DateRangeItem,
  ImageItem,
  Item,
  LinkItem,
  RatingItem,
  SeparatorItem,
  StringItem,
  TagsItem,
} from "@/types/resume";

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

export function isStringItem(item: Item): item is StringItem {
  return typeof item.value === "string";
}

export function isDateRangeItem(item: Item): item is DateRangeItem {
  return item.type === "date-range";
}

export function isLinkItem(item: Item): item is LinkItem {
  return item.type === "link";
}

export function isRatingItem(item: Item): item is RatingItem {
  return item.type === "rating";
}

export function isImageItem(item: Item): item is ImageItem {
  return item.type === "image";
}

export function isSeparatorItem(item: Item): item is SeparatorItem {
  return item.type === "separator";
}

export function isTagsItem(item: Item): item is TagsItem {
  return item.type === "tags";
}

function lookupMonth(monthStr: string): string | undefined {
  return MONTHS[Number.parseInt(monthStr, 10) - 1];
}

function formatSingleDate(value: string | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  const year = match?.[1];
  const monthCode = match?.[2];
  const month = monthCode ? lookupMonth(monthCode) : undefined;
  if (!year || !month) return value;

  const day = match[3];
  return day ? `${month} ${String(Number.parseInt(day, 10))}, ${year}` : `${month} ${year}`;
}

export function formatDateRange(
  value: DateRangeItem["value"],
  t: (key: string) => string,
): string {
  const start = formatSingleDate(value.startDate);
  if (!start) return "";
  const end = value.endDate !== undefined ? formatSingleDate(value.endDate) : t("present");
  return `${start} - ${end}`;
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 7) return date.toLocaleDateString();
  if (diffDays > 0) return `${String(diffDays)}d ago`;
  if (diffHours > 0) return `${String(diffHours)}h ago`;
  if (diffMins > 0) return `${String(diffMins)}m ago`;
  return "just now";
}

export function getItemTypeLabel(
  type: StringItem["type"],
  t: (key: string) => string,
): string {
  const labels: Record<StringItem["type"], string> = {
    heading: t("types.heading"),
    "sub-heading": t("types.sub-heading"),
    description: t("types.description"),
    location: t("types.location"),
    phone: t("types.phone"),
    email: t("types.email"),
  };
  return labels[type] || type;
}

export function parseDateValue(value: string): Date | null {
  if (!value) return null;
  for (const pattern of ["yyyy-MM-dd", "yyyy-MM", "yyyy"]) {
    const parsed = parse(value, pattern, new Date());
    if (isValid(parsed)) return parsed;
  }
  return null;
}

function validateSingleBound(dateStr: string, label: "Start" | "End"): { date?: Date; error?: string } {
  if (!dateStr) return { error: `${label} date is required` };
  const parsed = parseDateValue(dateStr);
  if (!parsed) return { error: `Invalid ${label.toLowerCase()} date format` };
  if (parsed.getFullYear() < 1935) return { error: "Date must be 1935 or later" };
  if (parsed > new Date()) return { error: `${label} date cannot be in the future` };
  return { date: parsed };
}

export function validateDateRange(start: string, end: string | undefined): string | null {
  const startCheck = validateSingleBound(start, "Start");
  if (startCheck.error || !startCheck.date) return startCheck.error ?? "Invalid start date format";

  if (end === undefined) return null;

  const endCheck = validateSingleBound(end, "End");
  if (endCheck.error || !endCheck.date) return endCheck.error ?? "Invalid end date format";

  if (endCheck.date.getTime() <= startCheck.date.getTime()) {
    return "End date must be after start date";
  }

  return null;
}
