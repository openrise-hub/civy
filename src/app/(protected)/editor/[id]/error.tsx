"use client";

import type * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.header");
  const tCommon = useTranslations("common");

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-4 shadow-sm">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
            {t("errorTitle")}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("errorDescription")}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {tCommon("retry")}
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {tCommon("backToDashboard")}
          </Link>
        </div>
      </div>
    </div>
  );
}
