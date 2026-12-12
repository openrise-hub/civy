"use client";

import type * as React from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardShell } from "@/components/app/DashboardShellContext";

export function ImportTriggerButton(): React.JSX.Element {
  const shell = useDashboardShell();
  return (
    <Button
      type="button"
      size="lg"
      variant="outline"
      onClick={() => { shell?.setImportOpen(true); }}
    >
      <Upload className="size-4" />
      <span>Import PDF / YAML / JSON</span>
    </Button>
  );
}
