import { getSafeHref } from "@/lib/url-safety";

export type InlineToken =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "italic"; text: string }
  | { kind: "link"; label: string; href: string };

const INLINE_PATTERN = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

function buildMatchedToken(match: RegExpExecArray): InlineToken {
  const linkLabel = match[1];
  const linkUrl = match[2];
  if (linkLabel !== undefined && linkUrl !== undefined) {
    const safeHref = getSafeHref(linkUrl);
    if (safeHref) {
      return { kind: "link", label: linkLabel, href: safeHref };
    }
    return { kind: "text", text: linkLabel };
  }

  const boldText = match[3];
  if (boldText !== undefined) {
    return { kind: "bold", text: boldText };
  }

  const italicText = match[4];
  if (italicText !== undefined) {
    return { kind: "italic", text: italicText };
  }

  return { kind: "text", text: match[0] };
}

export function parseInlineTokens(input: string): InlineToken[] {
  if (!input) return [];

  const tokens: InlineToken[] = [];
  let cursor = 0;
  INLINE_PATTERN.lastIndex = 0;

  let match = INLINE_PATTERN.exec(input);
  while (match !== null) {
    if (match.index > cursor) {
      tokens.push({ kind: "text", text: input.slice(cursor, match.index) });
    }
    tokens.push(buildMatchedToken(match));
    cursor = match.index + match[0].length;
    match = INLINE_PATTERN.exec(input);
  }

  if (cursor < input.length) {
    tokens.push({ kind: "text", text: input.slice(cursor) });
  }

  return tokens;
}

export function stripInlineFormatting(input: string): string {
  return parseInlineTokens(input)
    .map((token) => (token.kind === "link" ? token.label : token.text))
    .join("");
}
