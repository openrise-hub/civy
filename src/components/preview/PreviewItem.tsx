"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Item, LinkItem, RatingItem, StringItem } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { formatDateRange } from "@/lib/resume-helpers";
import { parseCssLineSpacing, toCssFontSize } from "@/lib/templates/metrics";
import { parseInlineTokens } from "@/lib/inline-format";
import { getSafeHref } from "@/lib/url-safety";
import { PreviewTags } from "./PreviewTags";

interface PreviewItemProps {
  item: Item;
  config: TemplateConfig;
}

type DescriptionBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "bullet" | "number"; items: string[] };

const DASH_REGEX = /^- (.*)/;
const NUMBER_REGEX = /^(\d+)\. (.*)/;

function parseDescriptionBlocks(text: string, bulletChar: string): DescriptionBlock[] {
  const escapedBullet = bulletChar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const bulletRegex = new RegExp(`^${escapedBullet} (.*)`);
  const blocks: DescriptionBlock[] = [];

  const pushListItem = (kind: "bullet" | "number", content: string): void => {
    const last = blocks[blocks.length - 1];
    if (last?.kind === kind) {
      last.items.push(content);
    } else {
      blocks.push({ kind, items: [content] });
    }
  };

  for (const line of text.split("\n")) {
    const bulletMatch = bulletRegex.exec(line) ?? DASH_REGEX.exec(line);
    if (bulletMatch?.[1] !== undefined) {
      pushListItem("bullet", bulletMatch[1]);
      continue;
    }
    const numberMatch = NUMBER_REGEX.exec(line);
    if (numberMatch?.[2] !== undefined) {
      pushListItem("number", numberMatch[2]);
      continue;
    }
    if (line.trim()) {
      blocks.push({ kind: "paragraph", text: line });
    }
  }
  return blocks;
}

function InlineFormattedText({
  text,
  linkColor,
  underline,
}: {
  text: string;
  linkColor: string;
  underline: boolean;
}): React.JSX.Element {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((token, idx) => {
        switch (token.kind) {
          case "bold":
            return <strong key={idx} style={{ fontWeight: 600 }}>{token.text}</strong>;
          case "italic":
            return <em key={idx}>{token.text}</em>;
          case "link":
            return (
              <a
                key={idx}
                href={token.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: linkColor, textDecoration: underline ? "underline" : "none" }}
              >
                {token.label}
              </a>
            );
          case "text":
            return <span key={idx}>{token.text}</span>;
        }
      })}
    </>
  );
}

function DescriptionPreview({
  text,
  config,
}: {
  text: string;
  config: TemplateConfig;
}): React.JSX.Element {
  const { colors, typography, entries, links } = config;
  const { highlights } = entries;
  const baseStyle: React.CSSProperties = {
    color: colors.body,
    margin: 0,
    fontSize: toCssFontSize(typography.fontSize.body),
    lineHeight: parseCssLineSpacing(typography.lineSpacing),
  };
  const spaceBetween = highlights.spaceBetweenItems || "0.1em";
  const listStyle: React.CSSProperties = {
    ...baseStyle,
    paddingLeft: highlights.spaceLeft || "0.15cm",
    margin: `${highlights.spaceAbove || "0cm"} 0`,
  };
  const blocks = parseDescriptionBlocks(text, highlights.bullet);

  return (
    <>
      {blocks.map((block, idx) => {
        if (block.kind === "paragraph") {
          return (
            <p key={idx} style={baseStyle}>
              <InlineFormattedText text={block.text} linkColor={colors.links} underline={links.underline} />
            </p>
          );
        }
        const Tag = block.kind === "bullet" ? "ul" : "ol";
        return (
          <Tag key={idx} style={listStyle}>
            {block.items.map((entry, entryIdx) => (
              <li key={entryIdx} style={{ ...baseStyle, margin: `${spaceBetween} 0` }}>
                <InlineFormattedText text={entry} linkColor={colors.links} underline={links.underline} />
              </li>
            ))}
          </Tag>
        );
      })}
    </>
  );
}

const CONTACT_ICON_MAP = {
  location: MapPin,
  phone: Phone,
  email: Mail,
} as const;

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

function StringItemPreview({
  item,
  config,
}: {
  item: StringItem;
  config: TemplateConfig;
}): React.JSX.Element {
  const { colors, typography, header } = config;

  if (item.type === "heading") {
    return (
      <h3
        style={{
          color: colors.name,
          fontSize: toCssFontSize(typography.fontSize.entryHeading),
          fontWeight: typography.bold.entryHeading ? 600 : 400,
          margin: 0,
          fontFamily: typography.fontFamily.name,
        }}
      >
        {item.value}
      </h3>
    );
  }
  if (item.type === "sub-heading") {
    return (
      <h4
        style={{
          color: colors.headline,
          fontSize: toCssFontSize(typography.fontSize.headline),
          fontWeight: typography.bold.headline ? 600 : 400,
          margin: 0,
          fontFamily: typography.fontFamily.headline,
        }}
      >
        {item.value}
      </h4>
    );
  }
  if (item.type === "description") {
    return <DescriptionPreview text={item.value} config={config} />;
  }

  const Icon = CONTACT_ICON_MAP[item.type];
  return (
    <span
      style={{
        color: colors.connections,
        fontSize: toCssFontSize(typography.fontSize.connections),
        fontFamily: typography.fontFamily.connections,
      }}
    >
      {header.connections.showIcons ? (
        <Icon size={12} style={{ display: "inline", marginRight: 4 }} />
      ) : null}
      {item.value}
    </span>
  );
}

function LinkPreview({
  item,
  config,
}: {
  item: LinkItem;
  config: TemplateConfig;
}): React.JSX.Element {
  const safeHref = getSafeHref(item.value.url);
  const label = item.value.label || item.value.url;
  const linkStyle: React.CSSProperties = {
    color: config.colors.links,
    textDecoration: config.links.underline ? "underline" : "none",
  };

  if (!safeHref) return <span style={linkStyle}>{label}</span>;

  return (
    <a href={safeHref} target="_blank" rel="noopener noreferrer" style={linkStyle}>
      {label}
      {config.links.showExternalLinkIcon ? " \u2197" : null}
    </a>
  );
}

function RatingPreview({
  item,
  config,
}: {
  item: RatingItem;
  config: TemplateConfig;
}): React.JSX.Element {
  const { label, score, max, display } = item.value;
  const safeScore = Math.max(0, Math.min(score, max));
  const accent = config.colors.sectionTitles || "#2563eb";

  let visual: React.ReactNode;
  switch (display) {
    case "stars":
      visual = (
        <span style={{ color: accent }}>
          {"★".repeat(safeScore)}
          {"☆".repeat(max - safeScore)}
        </span>
      );
      break;
    case "dots":
      visual = (
        <div style={{ display: "flex", gap: "4px" }}>
          {Array.from({ length: max }, (_, idx) => (
            <span
              key={idx}
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: idx < safeScore ? accent : "#e5e7eb",
              }}
            />
          ))}
        </div>
      );
      break;
    case "bar":
      visual = (
        <div
          style={{
            flex: 1,
            maxWidth: "100px",
            height: "6px",
            background: "#e5e7eb",
            borderRadius: "3px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${String((safeScore / max) * 100)}%`,
              height: "100%",
              backgroundColor: accent,
              borderRadius: "3px",
            }}
          />
        </div>
      );
      break;
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: toCssFontSize(config.typography.fontSize.body),
        color: config.colors.body,
      }}
    >
      <span style={{ flexShrink: 0, minWidth: "80px" }}>{label}</span>
      {visual}
    </div>
  );
}

export function PreviewItem({ item, config }: PreviewItemProps): React.JSX.Element | null {
  const t = useTranslations("resume");
  if (!item.visible) return null;
  if (isStringItem(item)) return <StringItemPreview item={item} config={config} />;

  switch (item.type) {
    case "date-range":
      return (
        <span
          style={{
            fontStyle: "italic",
            color: config.colors.connections,
            fontSize: toCssFontSize(config.typography.fontSize.connections),
          }}
        >
          {formatDateRange(item.value, t)}
        </span>
      );
    case "link":
      return <LinkPreview item={item} config={config} />;
    case "rating":
      return <RatingPreview item={item} config={config} />;
    case "separator":
      return <hr style={{ border: "none", borderTop: "1px solid #d1d5db", margin: "8px 0" }} />;
    case "tags":
      return <PreviewTags item={item} config={config} />;
    case "image":
      return null;
  }
}
