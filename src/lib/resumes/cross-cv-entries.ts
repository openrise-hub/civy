import { isLinkItem, isStringItem } from "@/lib/resume-helpers";
import type { Item, ItemType } from "@/types/resume";

function norm(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function truncatePreviewText(value: string, maxLen = 160): string {
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3)}...`;
}

const NON_EMPTY_CHECKERS: Record<ItemType, (item: Item) => boolean> = {
  heading: (item) => isStringItem(item) && item.value.trim().length > 0,
  "sub-heading": (item) => isStringItem(item) && item.value.trim().length > 0,
  description: (item) => isStringItem(item) && item.value.trim().length > 0,
  location: (item) => isStringItem(item) && item.value.trim().length > 0,
  phone: (item) => isStringItem(item) && item.value.trim().length > 0,
  email: (item) => isStringItem(item) && item.value.trim().length > 0,
  link: (item) =>
    isLinkItem(item) && (item.value.url.trim().length > 0 || item.value.label.trim().length > 0),
  tags: (item) =>
    item.type === "tags" && item.value.items.some((entry) => entry.trim().length > 0),
  "date-range": (item) =>
    item.type === "date-range" &&
    (item.value.startDate.trim().length > 0 || (item.value.endDate?.trim().length ?? 0) > 0),
  rating: (item) => item.type === "rating" && item.value.label.trim().length > 0,
  image: (item) => item.type === "image" && item.value.url.trim().length > 0,
  separator: () => false,
};

export function isNonEmptyItem(item: Item): boolean {
  return NON_EMPTY_CHECKERS[item.type](item);
}

const FINGERPRINT_BUILDERS: Record<ItemType, (item: Item) => string> = {
  heading: (item) => (isStringItem(item) ? `heading:${norm(item.value)}` : "heading:"),
  "sub-heading": (item) =>
    isStringItem(item) ? `sub-heading:${norm(item.value)}` : "sub-heading:",
  description: (item) =>
    isStringItem(item) ? `description:${norm(item.value)}` : "description:",
  location: (item) => (isStringItem(item) ? `location:${norm(item.value)}` : "location:"),
  phone: (item) => (isStringItem(item) ? `phone:${norm(item.value)}` : "phone:"),
  email: (item) => (isStringItem(item) ? `email:${norm(item.value)}` : "email:"),
  "date-range": (item) =>
    item.type === "date-range"
      ? `date:${norm(item.value.startDate)}-${norm(item.value.endDate ?? "")}`
      : "date:",
  link: (item) =>
    isLinkItem(item) ? `link:${norm(item.value.label)}|${norm(item.value.url)}` : "link:",
  rating: (item) =>
    item.type === "rating"
      ? `rating:${norm(item.value.label)}:${item.value.score}/${item.value.max}`
      : "rating:",
  image: (item) => (item.type === "image" ? `image:${norm(item.value.url)}` : "image:"),
  separator: () => "sep",
  tags: (item) =>
    item.type === "tags"
      ? `tags:${norm(item.value.name ?? "")}:${item.value.items.map(norm).filter(Boolean).join(",")}`
      : "tags:",
};

export function computeItemsFingerprint(items: Item[]): string {
  return items.map((item) => FINGERPRINT_BUILDERS[item.type](item)).join("\n");
}

function formatDateLabel(items: Item[]): string {
  const dateItem = items.find((item) => item.type === "date-range");
  if (dateItem?.type !== "date-range") return "";
  const start = dateItem.value.startDate.trim();
  const end = dateItem.value.endDate?.trim() ?? "";
  if (start && end) return `${start} - ${end}`;
  return start || end;
}

function buildDescriptionPreview(value: string, fallbackTitle: string): { title: string; preview: string } {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const firstLine = lines[0] ?? "";
  if (lines.length >= 2 && firstLine.length > 0 && firstLine.length <= 80 && !firstLine.startsWith("-")) {
    return { title: firstLine, preview: truncatePreviewText(lines.slice(1).join(" ")) };
  }
  return { title: fallbackTitle, preview: truncatePreviewText(value) };
}

function readStringValue(items: Item[], targetType: ItemType): string {
  const match = items.find((item) => item.type === targetType);
  return match && isStringItem(match) ? match.value.trim() : "";
}

function buildTagsPreviewText(items: Item[]): string {
  const tagsItem = items.find((item) => item.type === "tags");
  if (tagsItem?.type !== "tags") return "";
  return truncatePreviewText(tagsItem.value.items.join(" · "));
}

export function extractEntryPreview(
  items: Item[],
  fallbackTitle: string,
): { title: string; subtitle: string; dateLabel: string; preview: string } {
  const dateLabel = formatDateLabel(items);
  const headingText = readStringValue(items, "heading");
  const subHeadingText = readStringValue(items, "sub-heading");
  const descText = readStringValue(items, "description");
  const tagPreview = buildTagsPreviewText(items);

  if (headingText.length > 0) {
    return {
      title: headingText,
      subtitle: subHeadingText,
      dateLabel,
      preview: descText.length > 0 ? truncatePreviewText(descText) : tagPreview,
    };
  }

  const tagsItem = items.find((item) => item.type === "tags");
  if (tagsItem?.type === "tags") {
    const groupName = tagsItem.value.name?.trim();
    return {
      title: groupName && groupName.length > 0 ? groupName : fallbackTitle,
      subtitle: "",
      dateLabel,
      preview: tagPreview,
    };
  }

  if (descText.length > 0) {
    const parsed = buildDescriptionPreview(descText, fallbackTitle);
    return { title: parsed.title, subtitle: "", dateLabel, preview: parsed.preview };
  }

  return { title: fallbackTitle, subtitle: "", dateLabel, preview: "" };
}
