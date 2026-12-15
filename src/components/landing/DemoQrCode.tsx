import type React from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";

export const DEMO_QR_URL = "https://youtu.be/dQw4w9WgXcQ";

const QUIET_MODULES = 2;

export function buildCanonicalDemoQr(): {
  size: number;
  viewBoxSize: number;
  pathData: string;
} {
  const matrix = QRCode.create(DEMO_QR_URL, { errorCorrectionLevel: "M" });
  const size = matrix.modules.size;
  const segments: string[] = [];

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (matrix.modules.get(row, col)) {
        const x = col + QUIET_MODULES;
        const y = row + QUIET_MODULES;
        segments.push(`M${String(x)} ${String(y)}h1v1h-1z`);
      }
    }
  }

  return {
    size,
    viewBoxSize: size + QUIET_MODULES * 2,
    pathData: segments.join(""),
  };
}

const CANONICAL_DEMO_QR = buildCanonicalDemoQr();

export function DemoQrCode({
  className = "size-16 shrink-0",
}: {
  className?: string;
}): React.JSX.Element {
  const t = useTranslations("landing.hero");

  return (
    <svg
      viewBox={`0 0 ${String(CANONICAL_DEMO_QR.viewBoxSize)} ${String(CANONICAL_DEMO_QR.viewBoxSize)}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={t("qrAria")}
      className={`rounded-md bg-white ring-1 ring-[#E5E3DB] transition-transform duration-200 hover:scale-110 ${className}`}
    >
      <rect
        x="0"
        y="0"
        width={CANONICAL_DEMO_QR.viewBoxSize}
        height={CANONICAL_DEMO_QR.viewBoxSize}
        fill="#FFFFFF"
      />
      <path d={CANONICAL_DEMO_QR.pathData} fill="#0B1215" />
    </svg>
  );
}
