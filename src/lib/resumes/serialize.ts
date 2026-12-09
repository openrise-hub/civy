import type { Item, Resume } from "@/types/resume";
import { isStringItem } from "@/lib/resume-helpers";

type NonStringItem = Exclude<Item, { value: string }>;

const NON_STRING_SERIALIZERS: {
  [K in NonStringItem["type"]]: (item: Extract<NonStringItem, { type: K }>) => string;
} = {
  "date-range": (item) => `${item.value.startDate} - ${item.value.endDate ?? "Present"}`,
  link: (item) => item.value.label || item.value.url,
  rating: (item) => `${item.value.label} (${String(item.value.score)}/${String(item.value.max)})`,
  tags: (item) =>
    item.value.name
      ? `${item.value.name}: ${item.value.items.join(", ")}`
      : item.value.items.join(", "),
  image: (item) => item.value.alt ?? "",
  separator: () => "",
};

function serializeItemValue(item: Item): string {
  if (isStringItem(item)) return item.value;
  switch (item.type) {
    case "date-range":
      return NON_STRING_SERIALIZERS["date-range"](item);
    case "link":
      return NON_STRING_SERIALIZERS.link(item);
    case "rating":
      return NON_STRING_SERIALIZERS.rating(item);
    case "tags":
      return NON_STRING_SERIALIZERS.tags(item);
    case "image":
      return NON_STRING_SERIALIZERS.image(item);
    case "separator":
      return NON_STRING_SERIALIZERS.separator(item);
  }
}

export function serializeResumeToText(resume: Resume): string {
  const parts: string[] = [resume.personal.fullName, resume.personal.jobTitle ?? ""].filter(
    Boolean,
  );

  for (const section of resume.sections) {
    if (!section.visible) continue;
    const items = section.content.items
      .filter((item) => item.visible && item.type !== "separator")
      .map(serializeItemValue)
      .filter(Boolean);
    if (items.length > 0) {
      parts.push(`\n${section.title.toUpperCase()}\n${items.join("\n")}`);
    }
  }

  return parts.join("\n");
}
