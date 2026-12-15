"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { ThinkingOrb } from "thinking-orbs";

const ORB_SIZES = { sm: 20, md: 20, lg: 64 } as const;

export function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }): React.JSX.Element {
  const t = useTranslations("common");
  return <ThinkingOrb state="solving" size={ORB_SIZES[size]} aria-label={t("loadingAria")} />;
}

export function LoadingPage(): React.JSX.Element {
  const t = useTranslations("common");
  return (
    <div className="min-h-dvh flex items-center justify-center bg-background">
      <div className="civy-loading-enter flex flex-col items-center gap-3">
        <ThinkingOrb state="solving" size={64} aria-label={t("loadingPageAria")} />
      </div>
    </div>
  );
}

export function ContentLoading(): React.JSX.Element {
  const t = useTranslations("common");
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="civy-loading-enter flex flex-col items-center gap-3">
        <ThinkingOrb state="solving" size={64} aria-label={t("loadingViewAria")} />
      </div>
    </div>
  );
}
