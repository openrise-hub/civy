"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import type { Item, PersonalInfo } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { parseDimensionToPoints, toCssFontSize } from "@/lib/templates/metrics";
import { PreviewItem } from "./PreviewItem";

export const INTERACTIVE_HEADER_CLASS =
  "group/hdr cursor-pointer rounded-sm outline outline-1 outline-transparent transition-[outline-color,background-color] hover:outline-emerald-600/45 hover:bg-emerald-600/[0.03] focus-visible:outline-emerald-600 focus-visible:bg-emerald-600/[0.04]";

export function getInteractiveElementProps(
  onSelect: (() => void) | undefined,
  label: string,
): {
  role?: "button";
  tabIndex?: number;
  "aria-label"?: string;
  onClick?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>) => void;
} {
  if (!onSelect) return {};
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: onSelect,
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect();
      }
    },
  };
}

export function HeaderAvatar({
  src,
  alt,
  centered,
  borderColor,
  size = 56,
}: {
  src: string;
  alt: string;
  centered: boolean;
  borderColor: string;
  size?: number;
}): React.JSX.Element {
  return (
    <img
      src={src}
      alt={alt}
      style={{
        width: size,
        height: size,
        borderRadius: "9999px",
        objectFit: "cover",
        flexShrink: 0,
        margin: centered ? "0 auto 8px auto" : 0,
        border: `1.5px solid ${borderColor}`,
      }}
    />
  );
}

export function withHeaderColorOverride(
  config: TemplateConfig,
  textColor: string,
  mutedColor: string,
): TemplateConfig {
  return {
    ...config,
    colors: {
      ...config.colors,
      body: textColor,
      name: textColor,
      headline: mutedColor,
      connections: mutedColor,
      links: textColor,
    },
  };
}

function resolveConnectionAlign(
  stacked: boolean,
  justify: "center" | "flex-start" | "flex-end",
): "center" | "flex-start" | "flex-end" {
  if (!stacked) return "center";
  return justify === "flex-end" ? "flex-end" : "flex-start";
}

export function HeaderConnections({
  items,
  config,
  justify,
  stacked = false,
}: {
  items: Item[];
  config: TemplateConfig;
  justify: "center" | "flex-start" | "flex-end";
  stacked?: boolean;
}): React.JSX.Element | null {
  if (items.length === 0) return null;
  const { colors, typography, header } = config;
  const gapPx = Math.min(12, Math.max(4, parseDimensionToPoints(header.connections.spaceBetweenConnections)));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: stacked ? "column" : "row",
        flexWrap: stacked ? "nowrap" : "wrap",
        alignItems: resolveConnectionAlign(stacked, justify),
        justifyContent: stacked ? "flex-start" : justify,
        gap: stacked ? 3 : `${String(gapPx)}px`,
        fontSize: toCssFontSize(typography.fontSize.connections),
        fontFamily: typography.fontFamily.connections,
        color: colors.connections,
        lineHeight: 1.3,
      }}
    >
      {items.map((item, idx) => (
        <span key={item.id} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <PreviewItem item={item} config={config} />
          {!stacked && header.connections.separator && idx < items.length - 1 ? (
            <span style={{ color: colors.connections, opacity: 0.7 }}>{header.connections.separator}</span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

interface VariantHeaderProps {
  personal: PersonalInfo;
  config: TemplateConfig;
  visibleDetails: Item[];
  onSelect?: (() => void) | undefined;
}

function getBannerPalette(config: TemplateConfig): {
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  padX: number;
} {
  const layout = config.layout;
  return {
    bg: layout?.bannerBackground ?? "#0B1215",
    fg: layout?.bannerTextColor ?? "#F7F6F2",
    muted: layout?.bannerSubtextColor ?? "#CBD5E1",
    accent: layout?.accentBarColor ?? config.colors.sectionTitles,
    padX: Math.max(24, parseDimensionToPoints(config.page.leftMargin)),
  };
}

export function BannerHeader({
  personal,
  config,
  visibleDetails,
  onSelect,
}: VariantHeaderProps): React.JSX.Element {
  const tResume = useTranslations("resume");
  const { bg, fg, muted, accent, padX } = getBannerPalette(config);
  const invertedConfig = withHeaderColorOverride(config, fg, muted);
  const avatarSrc = personal.avatar?.trim() ?? "";

  return (
    <header
      {...getInteractiveElementProps(onSelect, tResume("editPersonalHeader"))}
      className={onSelect ? INTERACTIVE_HEADER_CLASS : undefined}
      style={{
        backgroundColor: bg,
        color: fg,
        padding: `24px ${String(padX)}px 20px ${String(padX)}px`,
        borderBottom: `3px solid ${accent}`,
        display: "flex",
        alignItems: "center",
        gap: 16,
      }}
    >
      {avatarSrc ? (
        <HeaderAvatar src={avatarSrc} alt={personal.fullName || tResume("profileAlt")} centered={false} borderColor={accent} size={60} />
      ) : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1
          style={{
            fontSize: toCssFontSize(config.typography.fontSize.name),
            fontWeight: 700,
            fontFamily: config.typography.fontFamily.name,
            margin: "0 0 3px 0",
            letterSpacing: "-0.025em",
            lineHeight: 1.15,
            color: fg,
          }}
        >
          {personal.fullName}
        </h1>
        {personal.jobTitle ? (
          <p
            style={{
              fontSize: toCssFontSize(config.typography.fontSize.headline),
              fontWeight: 500,
              fontFamily: config.typography.fontFamily.headline,
              margin: "0 0 8px 0",
              lineHeight: 1.25,
              color: accent,
            }}
          >
            {personal.jobTitle}
          </p>
        ) : null}
        <HeaderConnections items={visibleDetails} config={invertedConfig} justify="flex-start" />
      </div>
    </header>
  );
}

export function SplitExecutiveHeader({
  personal,
  config,
  visibleDetails,
  onSelect,
}: VariantHeaderProps): React.JSX.Element {
  const tResume = useTranslations("resume");
  const { colors, typography } = config;
  const avatarSrc = personal.avatar?.trim() ?? "";

  return (
    <header
      {...getInteractiveElementProps(onSelect, tResume("editPersonalHeader"))}
      className={onSelect ? INTERACTIVE_HEADER_CLASS : undefined}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 16,
        paddingBottom: 12,
        marginBottom: 14,
        borderBottom: `2px solid ${colors.sectionTitles}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
        {avatarSrc ? (
          <HeaderAvatar src={avatarSrc} alt={personal.fullName || tResume("profileAlt")} centered={false} borderColor={colors.sectionTitles} size={52} />
        ) : null}
        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              fontSize: toCssFontSize(typography.fontSize.name),
              fontWeight: typography.bold.name ? 700 : 400,
              fontFamily: typography.fontFamily.name,
              margin: "0 0 2px 0",
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              color: colors.name,
              fontVariant: typography.smallCaps.name ? "small-caps" : "normal",
            }}
          >
            {personal.fullName}
          </h1>
          {personal.jobTitle ? (
            <p
              style={{
                fontSize: toCssFontSize(typography.fontSize.headline),
                fontWeight: typography.bold.headline ? 600 : 400,
                fontFamily: typography.fontFamily.headline,
                margin: 0,
                lineHeight: 1.25,
                color: colors.headline,
              }}
            >
              {personal.jobTitle}
            </p>
          ) : null}
        </div>
      </div>
      <div style={{ flexShrink: 0, maxWidth: "42%" }}>
        <HeaderConnections items={visibleDetails} config={config} justify="flex-end" stacked />
      </div>
    </header>
  );
}
