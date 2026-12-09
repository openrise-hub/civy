"use client";

import type React from "react";
import { Document, Page, Text } from "@react-pdf/renderer";
import type { Resume } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import { PdfRenderer } from "./engine/PdfRenderer";
import type { PdfTranslations } from "./engine/ItemRenderers";
import "@/lib/fonts/register";

interface UniversalPdfProps {
  resume: Resume;
  templateName?: string;
  templateConfig?: Partial<TemplateConfig> | undefined;
  translations: PdfTranslations;
}

function tryResolveTemplateConfig(
  templateName: string,
  templateConfig?: Partial<TemplateConfig>,
): TemplateConfig | null {
  try {
    return resolveTemplateConfig(templateName, templateConfig);
  } catch {
    return null;
  }
}

export function UniversalPdf({
  resume,
  templateName = "modern",
  templateConfig,
  translations,
}: UniversalPdfProps): React.JSX.Element {
  const resolvedConfig = tryResolveTemplateConfig(templateName, templateConfig);

  if (!resolvedConfig) {
    return (
      <Document>
        <Page style={{ padding: 40 }}>
          <Text style={{ color: "red", fontSize: 16 }}>
            Error loading template: {templateName}
          </Text>
        </Page>
      </Document>
    );
  }

  return (
    <PdfRenderer
      resume={resume}
      templateConfig={resolvedConfig}
      translations={translations}
    />
  );
}
