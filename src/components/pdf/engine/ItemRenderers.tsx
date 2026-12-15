import type React from "react";
import { Link, Text, View } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import type { TemplateConfig } from "@/types/template";
import type { Item, RatingItem, StringItem, TagDisplayStyle, TagsItem } from "@/types/resume";
import { formatDateRange } from "@/lib/resume-helpers";
import { getSafeHref } from "@/lib/url-safety";
import { resolveTagChipSurface } from "@/lib/templates/color-contrast";
import { renderPdfDescription } from "./pdf-inline";
import type { PdfStyleSheet } from "./pdf-styles";

export interface PdfTranslations {
  present: string;
  phone: string;
  email: string;
  image: string;
  location: string;
  website: string;
  [key: string]: string;
}

type PdfColors = TemplateConfig["colors"];

const CONTACT_LABELS: Record<"location" | "phone" | "email", { key: keyof PdfTranslations; fallback: string }> = {
  location: { key: "location", fallback: "Location" },
  phone: { key: "phone", fallback: "Phone" },
  email: { key: "email", fallback: "Email" },
};

function isStringItem(item: Item): item is StringItem {
  return (
    item.type === "heading" ||
    item.type === "sub-heading" ||
    item.type === "description" ||
    item.type === "location" ||
    item.type === "phone" ||
    item.type === "email"
  );
}

function renderStringItem(
  item: StringItem,
  styles: PdfStyleSheet,
  colors: PdfColors,
  translations?: PdfTranslations,
): React.ReactNode {
  if (item.type === "heading") {
    return <Text style={[styles.entryHeading, { fontWeight: "bold" }]}>{item.value}</Text>;
  }
  if (item.type === "sub-heading") {
    return <Text style={[styles.headline, { color: colors.headline }]}>{item.value}</Text>;
  }
  if (item.type === "description") {
    return renderPdfDescription(item.value, styles, colors);
  }

  const labelConfig = CONTACT_LABELS[item.type];
  const label = translations?.[labelConfig.key] ?? labelConfig.fallback;
  return (
    <Text style={{ color: colors.connections, fontSize: styles.connectorFontSize }}>
      {label}: {item.value}
    </Text>
  );
}

function renderRatingItem(
  item: RatingItem,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  const { label, score, max, display } = item.value;
  const safeScore = Math.max(0, Math.min(score, max));
  const accent = colors.sectionTitles || colors.name || "#2563eb";

  switch (display) {
    case "stars":
      return (
        <View style={styles.ratingRow}>
          <Text style={styles.ratingLabel}>{label}</Text>
          <Text style={{ color: accent, fontSize: 10 }}>
            {"★".repeat(safeScore)}
            {"☆".repeat(max - safeScore)}
          </Text>
        </View>
      );
    case "dots":
      return (
        <View style={styles.ratingRow}>
          <Text style={styles.ratingLabel}>{label}</Text>
          <View style={styles.dotsContainer}>
            {Array.from({ length: max }, (_, idx) => (
              <View
                key={idx}
                style={[styles.dot, { backgroundColor: idx < safeScore ? accent : "#e5e7eb" }]}
              />
            ))}
          </View>
        </View>
      );
    case "bar":
      return (
        <View style={styles.ratingRow}>
          <Text style={styles.ratingLabel}>{label}</Text>
          <View style={styles.barContainer}>
            <View
              style={[
                styles.barFill,
                { width: `${String((safeScore / max) * 100)}%`, backgroundColor: accent },
              ]}
            />
          </View>
        </View>
      );
  }
}

function renderTagChips(tagItems: string[], chipStyle: Style): React.ReactNode {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      {tagItems.map((tag, idx) => (
        <Text key={`${tag}-${String(idx)}`} style={{ ...chipStyle, fontSize: 10 }}>
          {tag}
        </Text>
      ))}
    </View>
  );
}

function resolvePdfSurfaceProps(bodyColor: string): Style {
  const surface = resolveTagChipSurface(bodyColor);
  return surface.borderColor
    ? { backgroundColor: surface.backgroundColor, border: `0.75px solid ${surface.borderColor}` }
    : { backgroundColor: surface.backgroundColor };
}

function getChipStyleForDisplay(
  display: TagDisplayStyle,
  accent: string,
  bodyColor: string,
): Style | null {
  const surfaceStyle = resolvePdfSurfaceProps(bodyColor);
  const base: Style = { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 };
  switch (display) {
    case "outline":
      return { ...base, border: `1px solid ${accent}`, color: accent };
    case "soft":
      return { ...base, backgroundColor: `${accent}18`, color: accent };
    case "badge":
      return { ...base, ...surfaceStyle, color: bodyColor };
    case "pill":
      return { ...base, ...surfaceStyle, color: bodyColor, borderRadius: 999 };
    case "block":
    case "compact":
    case "dot":
    case "sep":
    case "text":
      return null;
  }
}

function renderDotTags(tagItems: string[], accent: string, bodyColor: string): React.ReactNode {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {tagItems.map((tag, idx) => (
        <View key={`${tag}-${String(idx)}`} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: accent }} />
          <Text style={{ fontSize: 12, color: bodyColor }}>{tag}</Text>
        </View>
      ))}
    </View>
  );
}

function renderBlockTags(tagItems: string[], bodyColor: string): React.ReactNode {
  const surfaceStyle = resolvePdfSurfaceProps(bodyColor);
  return (
    <View style={{ gap: 2 }}>
      {tagItems.map((tag, idx) => (
        <Text
          key={`${tag}-${String(idx)}`}
          style={{
            ...surfaceStyle,
            color: bodyColor,
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 4,
            fontSize: 10,
          }}
        >
          {tag}
        </Text>
      ))}
    </View>
  );
}

function renderCompactTags(tagItems: string[], bodyColor: string): React.ReactNode {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      {tagItems.map((tag, idx) => (
        <Text key={`${tag}-${String(idx)}`} style={{ fontSize: 9, color: bodyColor }}>
          {tag}
          {idx < tagItems.length - 1 ? "," : ""}
        </Text>
      ))}
    </View>
  );
}

const TAGS_RENDERERS: Record<
  TagDisplayStyle,
  (tagItems: string[], accent: string, bodyColor: string) => React.ReactNode
> = {
  outline: (tags, accent, body) =>
    renderTagChips(tags, getChipStyleForDisplay("outline", accent, body) ?? {}),
  soft: (tags, accent, body) =>
    renderTagChips(tags, getChipStyleForDisplay("soft", accent, body) ?? {}),
  badge: (tags, accent, body) =>
    renderTagChips(tags, getChipStyleForDisplay("badge", accent, body) ?? {}),
  pill: (tags, accent, body) =>
    renderTagChips(tags, getChipStyleForDisplay("pill", accent, body) ?? {}),
  sep: (tags, _accent, body) => <Text style={{ fontSize: 12, color: body }}>{tags.join(" \u2022 ")}</Text>,
  dot: (tags, accent, body) => renderDotTags(tags, accent, body),
  block: (tags, _accent, body) => renderBlockTags(tags, body),
  compact: (tags, _accent, body) => renderCompactTags(tags, body),
  text: (tags, _accent, body) => <Text style={{ fontSize: 12, color: body }}>{tags.join(", ")}</Text>,
};

function renderTagsBody(item: TagsItem, colors: PdfColors): React.ReactNode {
  const accent = colors.sectionTitles || colors.name || "#2563eb";
  return TAGS_RENDERERS[item.value.display](item.value.items, accent, colors.body);
}

function renderLinkPdfItem(
  item: Extract<Item, { type: "link" }>,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  const safeHref = getSafeHref(item.value.url);
  const label = item.value.label || item.value.url;
  if (!safeHref) return <Text style={{ color: colors.links }}>{label}</Text>;
  return (
    <Link src={safeHref} style={{ color: colors.links, textDecoration: styles.linkDecoration }}>
      {label}
    </Link>
  );
}

function renderDateRangePdfItem(
  item: Extract<Item, { type: "date-range" }>,
  styles: PdfStyleSheet,
  colors: PdfColors,
  translations?: PdfTranslations,
): React.ReactNode {
  const formatted = formatDateRange(item.value, (key) => translations?.[key] ?? "Present");
  return (
    <Text style={{ fontStyle: "italic", color: colors.connections, fontSize: styles.connectorFontSize }}>
      {formatted}
    </Text>
  );
}

function renderImagePdfItem(
  item: Extract<Item, { type: "image" }>,
  colors: PdfColors,
  translations?: PdfTranslations,
): React.ReactNode {
  return (
    <View style={{ alignItems: "center", marginBottom: 8 }}>
      <Text style={{ marginBottom: 4, fontSize: 10, color: colors.connections }}>
        {translations?.image ?? "Image"}: {item.value.alt ?? "Untitled"}
      </Text>
      <Text style={{ color: colors.body, fontStyle: "italic", fontSize: 8 }}>{item.value.url}</Text>
    </View>
  );
}

function renderInlineTextTags(
  item: TagsItem,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  const separator = item.value.display === "sep" ? " \u2022 " : ", ";
  return (
    <Text style={{ fontSize: styles.bodyFontSize, color: colors.body, marginBottom: 2 }}>
      {item.value.name ? (
        <Text style={{ fontWeight: "bold", color: colors.name }}>{item.value.name}: </Text>
      ) : null}
      {item.value.items.join(separator)}
    </Text>
  );
}

function renderTagsPdfItem(
  item: TagsItem,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  if (item.value.display === "text" || item.value.display === "sep") {
    return renderInlineTextTags(item, styles, colors);
  }
  return (
    <View style={{ marginBottom: 4 }}>
      {item.value.name ? (
        <Text style={{ fontWeight: "bold", fontSize: 10, marginBottom: 2, color: colors.body }}>
          {item.value.name}
        </Text>
      ) : null}
      {renderTagsBody(item, colors)}
    </View>
  );
}

export function renderPdfItem(
  item: Item,
  styles: PdfStyleSheet,
  colors: PdfColors,
  translations?: PdfTranslations,
): React.ReactNode {
  if (isStringItem(item)) return renderStringItem(item, styles, colors, translations);

  switch (item.type) {
    case "date-range":
      return renderDateRangePdfItem(item, styles, colors, translations);
    case "link":
      return renderLinkPdfItem(item, styles, colors);
    case "rating":
      return renderRatingItem(item, styles, colors);
    case "image":
      return renderImagePdfItem(item, colors, translations);
    case "separator":
      return <View style={{ height: 1, backgroundColor: "#d1d5db", marginVertical: 8 }} />;
    case "tags":
      return renderTagsPdfItem(item, styles, colors);
  }
}
