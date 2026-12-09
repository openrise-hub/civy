"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogTrigger,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPanel,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toggleResumeVisibility, regenerateSlug } from "@/lib/resumes/management-actions";
import { toastManager } from "@/components/ui/toast";
import {
  ShareIcon,
  CopyIcon,
  CheckIcon,
  RefreshCwIcon,
  GlobeIcon,
  LockIcon,
} from "lucide-react";

interface ShareModalProps {
  resumeId: string;
  initialIsPublic: boolean;
  initialSlug: string | null;
  iconOnly?: boolean;
}

function ShareLinkPanel({
  shareUrl,
  copied,
  isLoading,
  onCopy,
  onRegenerate,
}: {
  shareUrl: string;
  copied: boolean;
  isLoading: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
}): React.JSX.Element {
  const t = useTranslations("share");
  return (
    <div className="space-y-3">
      <Label>{t("shareLink")}</Label>
      <div className="flex gap-2">
        <Input readOnly value={shareUrl} className="font-mono text-sm" />
        <Button size="icon" variant="outline" onClick={onCopy} aria-label={t("copyLink")}>
          {copied ? <CheckIcon className="size-4 text-green-500" /> : <CopyIcon className="size-4" />}
        </Button>
      </div>
      <Button
        size="sm"
        variant="ghost"
        onClick={onRegenerate}
        disabled={isLoading}
        className="text-muted-foreground"
      >
        <RefreshCwIcon className="size-4" />
        {t("regenerate")}
      </Button>
      <p className="text-xs text-muted-foreground">{t("regenerateWarning")}</p>
    </div>
  );
}

function VisibilityToggleCard({
  isPublic,
  isLoading,
  onToggle,
}: {
  isPublic: boolean;
  isLoading: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const t = useTranslations("share");
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-3">
        {isPublic ? (
          <GlobeIcon className="size-5 text-green-500" />
        ) : (
          <LockIcon className="size-5 text-muted-foreground" />
        )}
        <div>
          <Label htmlFor="public-toggle" className="font-medium">{t("makePublic")}</Label>
          <p className="text-sm text-muted-foreground">
            {isPublic ? t("publicDescription") : t("privateDescription")}
          </p>
        </div>
      </div>
      <Switch id="public-toggle" checked={isPublic} onCheckedChange={onToggle} disabled={isLoading} />
    </div>
  );
}

export function ShareModal({
  resumeId,
  initialIsPublic,
  initialSlug,
  iconOnly,
}: ShareModalProps): React.JSX.Element {
  const t = useTranslations("share");
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [slug, setSlug] = useState(initialSlug);
  const [prevInitial, setPrevInitial] = useState({ initialIsPublic, initialSlug });
  if (prevInitial.initialIsPublic !== initialIsPublic || prevInitial.initialSlug !== initialSlug) {
    setPrevInitial({ initialIsPublic, initialSlug });
    setIsPublic(initialIsPublic);
    setSlug(initialSlug);
  }
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = slug ? `${typeof window !== "undefined" ? window.location.origin : ""}/p/${slug}` : "";

  const handleToggle = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await toggleResumeVisibility(resumeId);
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      setIsPublic(result.isPublic);
      setSlug(result.slug);
      toastManager.add({ type: "success", title: result.isPublic ? t("nowPublic") : t("nowPrivate") });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await regenerateSlug(resumeId);
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      setSlug(result.slug);
      toastManager.add({ type: "success", title: t("linkRegenerated") });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (): Promise<void> => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => { setCopied(false); }, 2000);
    toastManager.add({ type: "success", title: t("copied") });
  };

  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <ShareIcon className="size-4" />
        {!iconOnly ? <span>{t("title")}</span> : null}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{isPublic ? t("publicDescription") : t("privateDescription")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="space-y-6">
            <VisibilityToggleCard isPublic={isPublic} isLoading={isLoading} onToggle={() => { void handleToggle(); }} />
            {isPublic && slug ? (
              <ShareLinkPanel
                shareUrl={shareUrl}
                copied={copied}
                isLoading={isLoading}
                onCopy={() => { void handleCopy(); }}
                onRegenerate={() => { void handleRegenerate(); }}
              />
            ) : null}
          </div>
        </DialogPanel>
        <DialogFooter variant="bare">
          <DialogClose render={<Button variant="outline" />}>{t("close")}</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
