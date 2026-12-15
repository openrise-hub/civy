"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { DownloadIcon, QrCodeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadTextFile } from "@/lib/resumes/import-export";

export function ShareQrPanel({
  shareUrl,
  slug,
}: {
  shareUrl: string;
  slug: string;
}): React.JSX.Element | null {
  const t = useTranslations("share");
  const [dataUrl, setDataUrl] = useState<string>("");
  const [showQr, setShowQr] = useState(false);

  const qrTargetUrl = shareUrl ? `${shareUrl}?src=qr` : "";

  useEffect(() => {
    if (!showQr || !qrTargetUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(qrTargetUrl, {
      width: 168,
      margin: 1,
      color: { dark: "#0B1215", light: "#FFFFFF" },
    }).then((url) => {
      if (!cancelled) setDataUrl(url);
    }).catch(() => {
      if (!cancelled) setDataUrl("");
    });
    return () => { cancelled = true; };
  }, [showQr, qrTargetUrl]);

  const handleDownloadSvg = async (): Promise<void> => {
    if (!qrTargetUrl) return;
    const svg = await QRCode.toString(qrTargetUrl, {
      type: "svg",
      margin: 1,
      color: { dark: "#0B1215", light: "#FFFFFF" },
    });
    downloadTextFile(svg, `${slug}-qr.svg`, "image/svg+xml");
  };

  if (!shareUrl) return null;

  return (
    <div className="rounded-lg border border-border bg-muted/25 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <QrCodeIcon className="size-3.5 text-primary" />
          {t("qrHeading")}
        </span>
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => { setShowQr((prev) => !prev); }}
        >
          {showQr ? t("hideQr") : t("showQr")}
        </Button>
      </div>

      {showQr ? (
        <div className="flex items-center gap-4 pt-1">
          <div className="rounded-lg border border-border bg-white p-2 shrink-0">
            {dataUrl ? (
              <img src={dataUrl} alt={t("qrAlt", { url: shareUrl })} className="size-28 block" />
            ) : (
              <div className="size-28 bg-muted animate-pulse rounded" />
            )}
          </div>
          <div className="space-y-2 text-xs text-muted-foreground">
            <p className="leading-relaxed">
              {t("qrDesc")}
            </p>
            <Button type="button" size="xs" variant="outline" onClick={() => { void handleDownloadSvg(); }}>
              <DownloadIcon className="size-3" />
              {t("downloadSvg")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
