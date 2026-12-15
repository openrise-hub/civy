"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import type { PersonalInfo } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { parseDimensionToPoints, toCssFontSize } from "@/lib/templates/metrics";
import { getLayoutVariant } from "@/lib/templates/entry-layout";
import {
  BannerHeader,
  getInteractiveElementProps,
  HeaderAvatar,
  HeaderConnections,
  INTERACTIVE_HEADER_CLASS,
  SplitExecutiveHeader,
  withHeaderColorOverride,
} from "./PreviewHeaderVariants";

interface PreviewHeaderProps {
  personal: PersonalInfo;
  config: TemplateConfig;
  onSelect?: (() => void) | undefined;
}

function getSidebarPalette(config: TemplateConfig): { fg: string; muted: string; accent: string } {
  const layout = config.layout;
  return {
    fg: layout?.sidebarTextColor ?? config.colors.name,
    muted: layout?.sidebarMutedColor ?? config.colors.connections,
    accent: layout?.accentBarColor ?? config.colors.sectionTitles,
  };
}

export function SidebarIdentityHeader({
  personal,
  config,
  onSelect,
}: PreviewHeaderProps): React.JSX.Element {
  const tResume = useTranslations("resume");
  const { fg, muted, accent } = getSidebarPalette(config);
  const visibleDetails = personal.details.filter((item) => item.visible);
  const inverted = withHeaderColorOverride(config, fg, muted);
  const avatarSrc = personal.avatar?.trim() ?? "";

  return (
    <header
      {...getInteractiveElementProps(onSelect, tResume("editPersonalHeader"))}
      className={onSelect ? INTERACTIVE_HEADER_CLASS : undefined}
      style={{ paddingBottom: 14, marginBottom: 14, borderBottom: `1px solid ${muted}35` }}
    >
      {avatarSrc ? (
        <div style={{ marginBottom: 10 }}>
          <HeaderAvatar src={avatarSrc} alt={personal.fullName || tResume("profileAlt")} centered={false} borderColor={accent} size={64} />
        </div>
      ) : null}
      <h1
        style={{
          fontSize: toCssFontSize(config.typography.fontSize.name),
          fontWeight: 700,
          fontFamily: config.typography.fontFamily.name,
          margin: "0 0 4px 0",
          lineHeight: 1.15,
          letterSpacing: "-0.02em",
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
            margin: "0 0 12px 0",
            lineHeight: 1.3,
            color: accent,
          }}
        >
          {personal.jobTitle}
        </p>
      ) : null}
      <HeaderConnections items={visibleDetails} config={inverted} justify="flex-start" stacked />
    </header>
  );
}

function ClassicTitleBlock({
  personal,
  config,
}: {
  personal: PersonalInfo;
  config: TemplateConfig;
}): React.JSX.Element {
  const { colors, typography } = config;
  return (
    <>
      <h1
        style={{
          fontSize: toCssFontSize(typography.fontSize.name),
          fontWeight: typography.bold.name ? 700 : 400,
          fontFamily: typography.fontFamily.name,
          margin: "0 0 3px 0",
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
            margin: "0 0 6px 0",
            lineHeight: 1.25,
            color: colors.headline,
            fontVariant: typography.smallCaps.headline ? "small-caps" : "normal",
          }}
        >
          {personal.jobTitle}
        </p>
      ) : null}
    </>
  );
}

function ClassicHeader({ personal, config, onSelect }: PreviewHeaderProps): React.JSX.Element {
  const tResume = useTranslations("resume");
  const { colors, header } = config;
  const visibleDetails = personal.details.filter((item) => item.visible);
  const isCentered = header.alignment === "center";
  const avatarSrc = personal.avatar?.trim() ?? "";
  const sideBySide = avatarSrc.length > 0 && !isCentered;
  const bottomMargin = Math.min(18, Math.max(8, parseDimensionToPoints(header.spaceBelowConnections)));

  return (
    <header
      {...getInteractiveElementProps(onSelect, tResume("editPersonalHeader"))}
      className={onSelect ? INTERACTIVE_HEADER_CLASS : undefined}
      style={{
        textAlign: header.alignment,
        marginBottom: bottomMargin,
        display: sideBySide ? "flex" : "block",
        alignItems: "center",
        gap: sideBySide ? 14 : undefined,
      }}
    >
      {avatarSrc ? (
        <HeaderAvatar src={avatarSrc} alt={personal.fullName || tResume("profileAlt")} centered={isCentered} borderColor={colors.sectionTitles} />
      ) : null}
      <div style={{ flex: 1, minWidth: 0 }}>
        <ClassicTitleBlock personal={personal} config={config} />
        <HeaderConnections
          items={visibleDetails}
          config={config}
          justify={isCentered ? "center" : "flex-start"}
        />
      </div>
    </header>
  );
}

export function PreviewHeader({ personal, config, onSelect }: PreviewHeaderProps): React.JSX.Element {
  const variant = getLayoutVariant(config);
  const visibleDetails = personal.details.filter((item) => item.visible);

  if (variant === "banner-header") {
    return <BannerHeader personal={personal} config={config} visibleDetails={visibleDetails} onSelect={onSelect} />;
  }
  if (variant === "two-column-header") {
    return <SplitExecutiveHeader personal={personal} config={config} visibleDetails={visibleDetails} onSelect={onSelect} />;
  }
  return <ClassicHeader personal={personal} config={config} onSelect={onSelect} />;
}
