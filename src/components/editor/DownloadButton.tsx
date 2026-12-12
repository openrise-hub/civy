"use client";

import type * as React from "react";
import { useCallback, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { useResumeStore } from "@/stores/useResumeStore";
import { UniversalPdf } from "@/components/pdf/UniversalPdf";
import { DownloadIcon, LoaderIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, type ButtonProps } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { trackEvent } from "@/lib/analytics/actions";

interface DownloadButtonProps extends ButtonProps {
  fileName?: string;
}

export function DownloadButton({
  className,
  variant = "default",
  size = "sm",
  fileName,
  ...props
}: DownloadButtonProps): React.JSX.Element {
  const t = useTranslations("editor.preview");
  const tResume = useTranslations("resume");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = useCallback(async (): Promise<void> => {
    setIsGenerating(true);

    try {
      const resume = useResumeStore.getState().resume;
      const translations = {
        present: tResume("present"),
        phone: tResume("phone"),
        email: tResume("email"),
        image: tResume("image"),
        location: tResume("location"),
        website: tResume("website"),
      };

      const pdfDocument = (
        <UniversalPdf
          resume={resume}
          templateName={resume.metadata.template || "modern"}
          templateConfig={resume.metadata.templateConfig}
          translations={translations}
        />
      );

      const blob = await pdf(pdfDocument).toBlob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = fileName ?? sanitizePdfFilename(resume.personal.fullName, resume.title);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      void trackEvent("download", resume.id);
    } catch {
      toastManager.add({ type: "error", title: "Failed to generate PDF" });
    } finally {
      setIsGenerating(false);
    }
  }, [fileName, tResume]);

  return (
    <Button
      disabled={isGenerating}
      variant={variant}
      size={size}
      className={className}
      onClick={() => {
        void handleDownload();
      }}
      {...props}
    >
      {isGenerating ? (
        <LoaderIcon className="size-4 animate-spin" />
      ) : (
        <DownloadIcon className="size-4" />
      )}
      {isGenerating ? "Generating..." : t("download")}
    </Button>
  );
}
