import type React from "react";
import { Link, Text, View } from "@react-pdf/renderer";
import type { TemplateConfig } from "@/types/template";
import { parseInlineTokens } from "@/lib/inline-format";
import type { PdfStyleSheet } from "./pdf-styles";

type PdfColors = TemplateConfig["colors"];

function renderPdfInlineTokens(
  text: string,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  const tokens = parseInlineTokens(text);
  return tokens.map((token, idx) => {
    switch (token.kind) {
      case "bold":
        return (
          <Text key={idx} style={{ fontWeight: "bold" }}>
            {token.text}
          </Text>
        );
      case "italic":
        return (
          <Text key={idx} style={{ fontStyle: "italic" }}>
            {token.text}
          </Text>
        );
      case "link":
        return (
          <Link
            key={idx}
            src={token.href}
            style={{ color: colors.links, textDecoration: styles.linkDecoration }}
          >
            {token.label}
          </Link>
        );
      case "text":
        return <Text key={idx}>{token.text}</Text>;
    }
  });
}

export function renderPdfDescription(
  rawText: string,
  styles: PdfStyleSheet,
  colors: PdfColors,
): React.ReactNode {
  const lines = rawText.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length === 0) return null;
  return (
    <View style={{ gap: 2 }}>
      {lines.map((line, idx) => {
        const bulletMatch = /^[-•]\s+(.*)/.exec(line);
        if (bulletMatch?.[1] !== undefined) {
          return (
            <View key={idx} style={{ flexDirection: "row", gap: 4, paddingLeft: 4 }}>
              <Text style={{ color: colors.body, fontSize: styles.bodyFontSize }}>•</Text>
              <Text style={{ color: colors.body, fontSize: styles.bodyFontSize, flex: 1 }}>
                {renderPdfInlineTokens(bulletMatch[1], styles, colors)}
              </Text>
            </View>
          );
        }
        return (
          <Text key={idx} style={{ color: colors.body, fontSize: styles.bodyFontSize }}>
            {renderPdfInlineTokens(line, styles, colors)}
          </Text>
        );
      })}
    </View>
  );
}
