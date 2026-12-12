"use client";

import type React from "react";
import type { Item, PersonalInfo } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { toCssFontSize } from "@/lib/templates/metrics";
import { PreviewItem } from "./PreviewItem";

interface PreviewHeaderProps {
  personal: PersonalInfo;
  config: TemplateConfig;
  onSelect?: (() => void) | undefined;
}

const INTERACTIVE_CLASS =
  "group/hdr cursor-pointer rounded-sm outline outline-1 outline-transparent transition-[outline-color,background-color] hover:outline-emerald-600/45 hover:bg-emerald-600/[0.03]";

function HeaderAvatar({
  src,
  alt,
  isCentered,
  borderColor,
}: {
  src: string;
  alt: string;
  isCentered: boolean;
  borderColor: string;
}): React.JSX.Element {
  return (
    <img
      src={src}
      alt={alt}
      style={{
        width: 58,
        height: 58,
        borderRadius: "9999px",
        objectFit: "cover",
        flexShrink: 0,
        margin: isCentered ? "0 auto 10px auto" : 0,
        border: `1.5px solid ${borderColor}`,
      }}
    />
  );
}

function HeaderConnections({
  items,
  config,
  isCentered,
}: {
  items: Item[];
  config: TemplateConfig;
  isCentered: boolean;
}): React.JSX.Element | null {
  if (items.length === 0) return null;
  const { colors, typography, header } = config;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: isCentered ? "center" : "flex-start",
        gap: header.connections.spaceBetweenConnections,
        fontSize: toCssFontSize(typography.fontSize.connections),
        fontFamily: typography.fontFamily.connections,
        color: colors.connections,
      }}
    >
      {items.map((item, idx) => (
        <span key={item.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <PreviewItem item={item} config={config} />
          {header.connections.separator && idx < items.length - 1 ? (
            <span style={{ color: colors.connections }}>{header.connections.separator}</span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

function buildHeaderTextStyles(config: TemplateConfig): {
  nameStyle: React.CSSProperties;
  headlineStyle: React.CSSProperties;
} {
  const { colors, typography, header } = config;
  return {
    nameStyle: {
      fontSize: toCssFontSize(typography.fontSize.name),
      fontWeight: typography.bold.name ? 700 : 400,
      fontFamily: typography.fontFamily.name,
      margin: `0 0 ${header.spaceBelowName} 0`,
      letterSpacing: "-0.02em",
      color: colors.name,
      fontVariant: typography.smallCaps.name ? "small-caps" : "normal",
    },
    headlineStyle: {
      fontSize: toCssFontSize(typography.fontSize.headline),
      fontWeight: typography.bold.headline ? 700 : 400,
      fontFamily: typography.fontFamily.headline,
      margin: `0 0 ${header.spaceBelowHeadline} 0`,
      color: colors.headline,
      fontVariant: typography.smallCaps.headline ? "small-caps" : "normal",
    },
  };
}

export function PreviewHeader({ personal, config, onSelect }: PreviewHeaderProps): React.JSX.Element {
  const { colors, header } = config;
  const { nameStyle, headlineStyle } = buildHeaderTextStyles(config);
  const visibleDetails = personal.details.filter((item) => item.visible);
  const isCentered = header.alignment === "center";
  const avatarSrc = personal.avatar?.trim() ?? "";
  const sideBySide = avatarSrc.length > 0 && !isCentered;

  return (
    <header
      onClick={onSelect}
      className={onSelect ? INTERACTIVE_CLASS : undefined}
      style={{
        textAlign: header.alignment,
        marginBottom: header.spaceBelowConnections,
        display: sideBySide ? "flex" : "block",
        alignItems: "center",
        gap: sideBySide ? 16 : undefined,
      }}
    >
      {avatarSrc ? (
        <HeaderAvatar
          src={avatarSrc}
          alt={personal.fullName || "Profile photo"}
          isCentered={isCentered}
          borderColor={colors.sectionTitles}
        />
      ) : null}

      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={nameStyle}>{personal.fullName}</h1>
        {personal.jobTitle ? <p style={headlineStyle}>{personal.jobTitle}</p> : null}
        <HeaderConnections items={visibleDetails} config={config} isCentered={isCentered} />
      </div>
    </header>
  );
}
