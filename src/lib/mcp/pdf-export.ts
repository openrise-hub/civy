import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { PdfRenderer } from "@/components/pdf/engine/PdfRenderer";
import type { PdfTranslations } from "@/components/pdf/engine/ItemRenderers";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { resolveTemplateConfig } from "@/lib/templates/resolver";
import type { Resume } from "@/types/resume";

const DEFAULT_PDF_TRANSLATIONS: PdfTranslations = {
  present: "Present",
  phone: "Phone",
  email: "Email",
  image: "Image",
  location: "Location",
  website: "Website",
};

let serverFontsRegistered = false;

function ensureServerFontsRegistered(): void {
  if (serverFontsRegistered) return;
  const fontDir = path.join(process.cwd(), "public", "fonts");
  const regular = path.join(fontDir, "Inter-Regular.woff");
  const bold = path.join(fontDir, "Inter-Bold.woff");
  const italic = path.join(fontDir, "Inter-Italic.woff");

  if (fs.existsSync(regular) && fs.existsSync(bold) && fs.existsSync(italic)) {
    Font.register({
      family: "Inter",
      fonts: [
        { src: regular, fontWeight: 400 },
        { src: bold, fontWeight: 700 },
        { src: italic, fontWeight: 400, fontStyle: "italic" },
      ],
    });
  }
  serverFontsRegistered = true;
}

export async function renderResumePdfBuffer(
  resume: Resume,
): Promise<{ buffer: Buffer; filename: string }> {
  ensureServerFontsRegistered();
  const templateConfig = resolveTemplateConfig(
    resume.metadata.template,
    resume.metadata.templateConfig,
  );
  const documentElement = PdfRenderer({
    resume,
    templateConfig,
    translations: DEFAULT_PDF_TRANSLATIONS,
  });
  const buffer = await renderToBuffer(documentElement);

  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("Generated PDF buffer failed header check");
  }

  return {
    buffer,
    filename: sanitizePdfFilename(resume.personal.fullName, resume.title),
  };
}
