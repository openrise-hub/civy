"use client";

import type React from "react";
import type { TagDisplayStyle, TagsItem } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { toCssFontSize } from "@/lib/templates/metrics";
import { resolveTagChipSurface } from "@/lib/templates/color-contrast";

function getTagChipStyle(
  display: TagDisplayStyle,
  bodyColor: string,
  accentColor: string,
  surfaceStyle: React.CSSProperties,
): React.CSSProperties {
  switch (display) {
    case "badge":
      return { display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "9pt", color: bodyColor, ...surfaceStyle };
    case "pill":
      return { display: "inline-block", padding: "2px 8px", borderRadius: "9999px", fontSize: "9pt", color: bodyColor, ...surfaceStyle };
    case "outline":
      return { display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "9pt", border: `1px solid ${accentColor}`, color: accentColor };
    case "soft":
      return { display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "9pt", backgroundColor: `${accentColor}18`, color: accentColor };
    case "compact":
      return { display: "inline-block", padding: "1px 4px", fontSize: "8pt", color: bodyColor };
    case "block":
      return { display: "block", padding: "2px 8px", fontSize: "9pt", color: bodyColor, marginBottom: "2px", borderRadius: "4px", ...surfaceStyle };
    case "dot":
      return { fontSize: "10pt", color: bodyColor };
    case "sep":
    case "text":
      return { fontSize: "11pt", color: bodyColor };
  }
}

function ChipTagsBody({
  nameHeading,
  tagItems,
  display,
  colors,
}: {
  nameHeading: React.ReactNode;
  tagItems: string[];
  display: TagDisplayStyle;
  colors: TemplateConfig["colors"];
}): React.JSX.Element {
  const accentColor = colors.sectionTitles || "#2563eb";
  const surface = resolveTagChipSurface(colors.body);
  const surfaceStyle: React.CSSProperties = surface.borderColor
    ? { backgroundColor: surface.backgroundColor, border: `1px solid ${surface.borderColor}` }
    : { backgroundColor: surface.backgroundColor };
  const chipStyle = getTagChipStyle(display, colors.body, accentColor, surfaceStyle);

  if (display === "dot") {
    return (
      <div style={{ marginBottom: "4px", width: "100%" }}>
        {nameHeading}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {tagItems.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "10pt", color: colors.body }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  backgroundColor: accentColor,
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
              {tag}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const gap = display === "compact" ? "2px" : "4px";
  const containerStyle: React.CSSProperties =
    display === "block"
      ? { display: "flex", flexDirection: "column", gap: "2px" }
      : { display: "flex", flexWrap: "wrap", gap };

  return (
    <div style={{ marginBottom: "4px", width: "100%" }}>
      {nameHeading}
      <div style={containerStyle}>
        {tagItems.map((tag, idx) => (
          <span key={`${tag}-${idx}`} style={chipStyle}>
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PreviewTags({
  item,
  config,
}: {
  item: TagsItem;
  config: TemplateConfig;
}): React.JSX.Element {
  const { colors, typography } = config;
  const { name, items: tagItems, display } = item.value;
  const bodyFontSize = toCssFontSize(typography.fontSize.body);

  if (display === "sep" || display === "text") {
    const separator = display === "sep" ? " \u2022 " : ", ";
    return (
      <p style={{ margin: "0 0 2px 0", width: "100%", fontSize: bodyFontSize, color: colors.body }}>
        {name ? <strong style={{ fontWeight: 600, color: colors.name }}>{name}: </strong> : null}
        <span>{tagItems.join(separator)}</span>
      </p>
    );
  }

  const nameHeading = name ? (
    <p style={{ fontWeight: 600, fontSize: "10pt", margin: "0 0 4px 0", color: colors.body }}>
      {name}
    </p>
  ) : null;

  return <ChipTagsBody nameHeading={nameHeading} tagItems={tagItems} display={display} colors={colors} />;
}
