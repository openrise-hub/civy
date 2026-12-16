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
import { updateCustomSlug } from "@/lib/resumes/workspace-actions";
import { normalizeVanitySlug } from "@/lib/resumes/defaults";
import { ShareQrPanel } from "@/components/editor/ShareQrPanel";
import { SharePrivacyPanel } from "@/components/editor/SharePrivacyPanel";
import { ShareDiscoveryPanel } from "@/components/editor/ShareDiscoveryPanel";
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
  resumeId,
  slug,
  shareUrl,
  copied,
  isLoading,
  onCopy,
  onRegenerate,
  onSaveCustomSlug,
}: {
  resumeId: string;
  slug: string;
  shareUrl: string;
  copied: boolean;
  isLoading: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
  onSaveCustomSlug: (nextSlug: string) => Promise<string | null>;
}): React.JSX.Element {
  const t = useTranslations("share");
  const [customDraft, setCustomDraft] = useState(slug);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [prevSlug, setPrevSlug] = useState(slug);
  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setCustomDraft(slug);
    setSlugError(null);
  }

  const normalizedDraft = normalizeVanitySlug(customDraft);
  const canSaveSlug = normalizedDraft.length >= 3 && normalizedDraft !== slug && !isLoading;

  const handleSaveSlug = async (): Promise<void> => {
    setSlugError(null);
    const err = await onSaveCustomSlug(customDraft);
    if (err) setSlugError(err);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t("shareLink")}</Label>
        <div className="flex gap-2">
          <Input readOnly value={shareUrl} className="font-mono text-sm" />
          <Button size="icon" variant="outline" onClick={onCopy} aria-label={t("copyLink")}>
            {copied ? <CheckIcon className="size-4 text-primary" /> : <CopyIcon className="size-4" />}
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="custom-slug-input" className="text-xs text-muted-foreground">{t("customLinkLabel")}</Label>
        <div className="flex items-center gap-2">
          <div className="flex flex-1 items-center rounded-lg border border-input bg-background px-2.5 h-9 text-xs" dir="ltr">
            <span className="font-mono text-muted-foreground shrink-0">/p/</span>
            <input
              id="custom-slug-input"
              type="text"
              value={customDraft}
              onChange={(e) => { setCustomDraft(e.target.value); setSlugError(null); }}
              maxLength={48}
              placeholder={t("customLinkPlaceholder")}
              className="w-full bg-transparent font-mono text-sm text-foreground outline-none pl-0.5"
            />
          </div>
          <Button size="sm" variant="outline" disabled={!canSaveSlug} onClick={() => { void handleSaveSlug(); }}>
            {t("customLinkSave")}
          </Button>
        </div>
        {slugError ? <p className="text-xs text-destructive">{slugError}</p> : null}
      </div>

      <ShareQrPanel shareUrl={shareUrl} slug={slug} />

      <SharePrivacyPanel resumeId={resumeId} shareUrl={shareUrl} />

      <ShareDiscoveryPanel resumeId={resumeId} shareUrl={shareUrl} />

      <div className="space-y-1 pt-1">
        <Button size="sm" variant="ghost" onClick={onRegenerate} disabled={isLoading} className="text-muted-foreground px-2">
          <RefreshCwIcon className="size-3.5" />
          {t("regenerate")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("regenerateWarning")}</p>
      </div>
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
          <GlobeIcon className="size-5 text-primary" />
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

function useShareState(resumeId: string, initialIsPublic: boolean, initialSlug: string | null) {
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
    } finally { setIsLoading(false); }
  };

  const handleRegenerate = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await regenerateSlug(resumeId);
      if (result.error) { toastManager.add({ type: "error", title: result.error }); return; }
      setSlug(result.slug);
      toastManager.add({ type: "success", title: t("linkRegenerated") });
    } finally { setIsLoading(false); }
  };

  const handleSaveCustomSlug = async (nextSlug: string): Promise<string | null> => {
    setIsLoading(true);
    try {
      const result = await updateCustomSlug(resumeId, nextSlug);
      if (result.error || !result.slug) return result.error ?? t("customLinkError");
      setSlug(result.slug);
      toastManager.add({ type: "success", title: t("customLinkSaved") });
      return null;
    } finally { setIsLoading(false); }
  };

  const handleCopy = async (): Promise<void> => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => { setCopied(false); }, 2000);
    toastManager.add({ type: "success", title: t("copied") });
  };

  return { isPublic, slug, shareUrl, isLoading, copied, handleToggle, handleRegenerate, handleSaveCustomSlug, handleCopy };
}

export function ShareModal({
  resumeId,
  initialIsPublic,
  initialSlug,
  iconOnly,
}: ShareModalProps): React.JSX.Element {
  const t = useTranslations("share");
  const share = useShareState(resumeId, initialIsPublic, initialSlug);

  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <ShareIcon className="size-4" />
        {!iconOnly ? <span>{t("title")}</span> : null}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{share.isPublic ? t("publicDescription") : t("privateDescription")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="space-y-5">
            <VisibilityToggleCard isPublic={share.isPublic} isLoading={share.isLoading} onToggle={() => { void share.handleToggle(); }} />
            {share.isPublic && share.slug ? (
              <ShareLinkPanel
                resumeId={resumeId}
                slug={share.slug}
                shareUrl={share.shareUrl}
                copied={share.copied}
                isLoading={share.isLoading}
                onCopy={() => { void share.handleCopy(); }}
                onRegenerate={() => { void share.handleRegenerate(); }}
                onSaveCustomSlug={share.handleSaveCustomSlug}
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
