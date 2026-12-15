import type * as React from "react";
import { cn } from "@/lib/utils";

export type BrandSurfaceMode = "paper" | "ink" | "emerald" | "mono-ink" | "mono-white";

export const CV_RIBBON_PATH =
  "M 139 164 L 168 164 L 205.44 60 L 175.44 60 L 156 114 L 135 58 C 122 24, 96 20, 72 20 C 33 20, 14 50, 14 92 C 14 134, 37 164, 74 164 L 130 164 C 120 144, 102 130, 76 130 C 54 130, 44 114, 44 92 C 44 70, 55 54, 75 54 C 93 54, 104 64, 112 86 L 139 164 Z";

export const SHARK_FIN_PATH = "M 178.32 52 Q 190 27 218.40 24 L 208.32 52 Z";

const SURFACE_PALETTE: Record<
  BrandSurfaceMode,
  { body: string; fin: string; liveWord: string }
> = {
  paper: { body: "#0B1215", fin: "#059669", liveWord: "#0B1215" },
  ink: { body: "#F7F6F2", fin: "#059669", liveWord: "#059669" },
  emerald: { body: "#F7F6F2", fin: "#0B1215", liveWord: "#0B1215" },
  "mono-ink": { body: "#0B1215", fin: "#0B1215", liveWord: "#0B1215" },
  "mono-white": { body: "#F7F6F2", fin: "#F7F6F2", liveWord: "#F7F6F2" },
};

export function CivyMonogram({
  mode = "ink",
  className = "h-7 w-auto",
  decorative = false,
}: {
  mode?: BrandSurfaceMode;
  className?: string;
  decorative?: boolean;
}): React.JSX.Element {
  const colors = SURFACE_PALETTE[mode];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 185"
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "civy.live"}
      aria-hidden={decorative ? true : undefined}
    >
      <path d={CV_RIBBON_PATH} fill={colors.body} />
      <path d={SHARK_FIN_PATH} fill={colors.fin} />
    </svg>
  );
}

export function CivyWordmark({
  mode = "ink",
  className = "text-xl",
}: {
  mode?: BrandSurfaceMode;
  className?: string;
}): React.JSX.Element {
  const colors = SURFACE_PALETTE[mode];
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex items-baseline font-extrabold leading-none tracking-[-0.035em]",
        className,
      )}
      style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
    >
      <span style={{ color: colors.body }}>civy</span>
      <span
        aria-hidden="true"
        className="inline-block mx-[0.06em] shrink-0"
        style={{
          width: "0.21em",
          height: "0.21em",
          backgroundColor: colors.fin,
        }}
      />
      <span className="sr-only">.</span>
      <span style={{ color: colors.liveWord }}>live</span>
    </span>
  );
}

export function CivyHorizontalLockup({
  mode = "ink",
  markClassName = "h-6 w-auto",
  textClassName = "text-xl",
  className = "",
}: {
  mode?: BrandSurfaceMode;
  markClassName?: string;
  textClassName?: string;
  className?: string;
}): React.JSX.Element {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <CivyMonogram mode={mode} className={markClassName} decorative />
      <CivyWordmark mode={mode} className={textClassName} />
    </span>
  );
}
