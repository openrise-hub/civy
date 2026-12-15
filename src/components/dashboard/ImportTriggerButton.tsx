"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardShell } from "@/components/app/DashboardShellContext";

export function ImportTriggerButton(): React.JSX.Element {
  const t = useTranslations("dashboard");
  const shell = useDashboardShell();

  return (
    <Button
      type="button"
      size="lg"
      variant="outline"
      onClick={() => { shell?.setImportOpen(true); }}
    >
      <Upload className="size-4" />
      <span>{t("importButton")}</span>
    </Button>
  );
}
