import type { PageSize } from "@/types/template";

export interface PageDimensions {
  readonly width: number;
  readonly height: number;
}

export const PAGE_DIMENSIONS: Record<PageSize, PageDimensions> = {
  a4: { width: 595, height: 842 },
  "us-letter": { width: 612, height: 792 },
};

export function parseDimensionToPoints(value: string): number {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) return 0;
  if (value.endsWith("pt")) return num;
  if (value.endsWith("cm")) return num * 28.35;
  if (value.endsWith("mm")) return num * 2.835;
  if (value.endsWith("in")) return num * 72;
  if (value.endsWith("em")) return num * 10;
  if (value.endsWith("px")) return num * 0.75;
  return num;
}

export function parseFontSizeToPoints(value: string): number {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) return 10;
  if (value.endsWith("pt")) return num;
  if (value.endsWith("em")) return num * 10;
  return num;
}

export function toCssFontSize(value: string): string {
  const num = Number.parseFloat(value);
  if (value.endsWith("pt") && !Number.isNaN(num)) return `${num}px`;
  return value;
}

export function parsePdfLineSpacing(value: string): number {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) return 1.4;
  if (value.endsWith("em")) return 1 + num;
  if (value.endsWith("pt")) return 1 + num / 10;
  return num;
}

export function parseCssLineSpacing(value: string): string {
  const num = Number.parseFloat(value);
  if (!Number.isNaN(num) && (value.endsWith("em") || value.endsWith("pt"))) {
    return String(1 + num);
  }
  return value;
}

export function formatTemplateString(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\b([A-Z_]+)\b/g, (match) =>
    Object.hasOwn(values, match) ? (values[match] ?? match) : match,
  );
}
