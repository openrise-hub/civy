"use client";

import type * as React from "react";
import { useCallback, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { CrownIcon, DownloadIcon, LoaderIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useResumeStore } from "@/stores/useResumeStore";
import { useUser } from "@/contexts/UserContext";
import { isProTemplate } from "@/constants/limits";
import { UniversalPdf } from "@/components/pdf/UniversalPdf";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { Button, type ButtonProps } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { trackEvent } from "@/lib/analytics/actions";

interface DownloadButtonProps extends ButtonProps {
  fileName?: string;
}

function getDownloadIcon(isGenerating: boolean, requiresUpgrade: boolean): React.JSX.Element {
  if (isGenerating) return <LoaderIcon className="size-4 animate-spin" />;
  if (requiresUpgrade) return <CrownIcon className="size-4" />;
  return <DownloadIcon className="size-4" />;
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
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const templateName = useResumeStore((state) => state.resume.metadata.template || "modern");
  const { isPremium } = useUser();
  const requiresUpgrade = !isPremium && isProTemplate(templateName);

  const handleDownload = useCallback(async (): Promise<void> => {
    const resume = useResumeStore.getState().resume;
    const activeTemplate = resume.metadata.template || "modern";
    if (!isPremium && isProTemplate(activeTemplate)) {
      setUpgradeOpen(true);
      return;
    }

    setIsGenerating(true);

    try {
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
          templateName={activeTemplate}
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
  }, [fileName, isPremium, tResume]);

  const icon = getDownloadIcon(isGenerating, requiresUpgrade);

  return (
    <>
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
        {icon}
        {isGenerating ? "Generating..." : t("download")}
      </Button>
      <UpgradeModal trigger={null} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </>
  );
}
