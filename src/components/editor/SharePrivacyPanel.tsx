"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, LockIcon, MessageSquareIcon, ShieldIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toastManager } from "@/components/ui/toast";
import {
  deleteReviewNoteAction,
  getSharePrivacyState,
  updateSharePrivacyAction,
  type SharePrivacyClientState,
} from "@/lib/resumes/share-privacy-actions";

function ReviewLinkCard({
  reviewUrl,
  notes,
  onDeleteNote,
}: {
  reviewUrl: string;
  notes: SharePrivacyClientState["reviewNotes"];
  onDeleteNote: (noteId: string) => void;
}): React.JSX.Element {
  const t = useTranslations("share");
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-2.5 rounded-lg border border-primary/25 bg-primary/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <MessageSquareIcon className="size-3.5 text-primary" />
          {t("reviewLinkHeading")}
        </span>
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(reviewUrl).then(() => {
              setCopied(true);
              setTimeout(() => { setCopied(false); }, 2000);
            });
          }}
        >
          {copied ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          <span>{copied ? t("copied") : t("copyLink")}</span>
        </Button>
      </div>
      <p className="font-mono text-[11px] text-muted-foreground break-all">{reviewUrl}</p>
      {notes.length > 0 ? (
        <div className="space-y-1.5 pt-1 border-t border-border/60">
          <p className="text-[11px] font-semibold text-foreground">{t("feedbackReceived", { count: notes.length })}</p>
          <div className="max-h-36 space-y-1.5 overflow-y-auto">
            {notes.map((note) => (
              <div key={note.id} className="flex items-start justify-between gap-2 rounded-md bg-card p-2 text-xs border border-border">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium text-foreground">
                    {note.authorName} <span className="font-normal text-muted-foreground">{t("feedbackSection", { section: note.sectionTitle })}</span>
                  </p>
                  <p className="text-muted-foreground leading-relaxed">{note.comment}</p>
                </div>
                <Button type="button" size="icon-xs" variant="ghost" onClick={() => { onDeleteNote(note.id); }} aria-label={t("deleteNoteAria")}>
                  <Trash2Icon className="size-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ContactMaskToggles({
  state,
  saving,
  onPersist,
}: {
  state: SharePrivacyClientState;
  saving: boolean;
  onPersist: (patch: Partial<SharePrivacyClientState>) => Promise<void>;
}): React.JSX.Element {
  const t = useTranslations("share");
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <label className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2">
        <span>{t("hideEmail")}</span>
        <Switch checked={state.hideEmail} disabled={saving} onCheckedChange={(v) => { void onPersist({ hideEmail: v }); }} />
      </label>
      <label className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2">
        <span>{t("hidePhone")}</span>
        <Switch checked={state.hidePhone} disabled={saving} onCheckedChange={(v) => { void onPersist({ hidePhone: v }); }} />
      </label>
      <label className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2">
        <span>{t("hideLocation")}</span>
        <Switch checked={state.hideLocation} disabled={saving} onCheckedChange={(v) => { void onPersist({ hideLocation: v }); }} />
      </label>
    </div>
  );
}

function PrivacyFieldsBody({
  state,
  saving,
  shareUrl,
  onPersist,
  onDeleteNote,
}: {
  state: SharePrivacyClientState;
  saving: boolean;
  shareUrl: string;
  onPersist: (
    patch: Partial<SharePrivacyClientState>,
    passcodeAction?: "keep" | "set" | "clear",
    newPasscode?: string,
  ) => Promise<void>;
  onDeleteNote: (noteId: string) => void;
}): React.JSX.Element {
  const t = useTranslations("share");
  const [passcodeInput, setPasscodeInput] = useState("");
  const reviewUrl = state.reviewEnabled && state.reviewToken ? `${shareUrl}?review=${state.reviewToken}` : "";

  return (
    <div className="space-y-3.5 pt-1 text-xs">
      <ContactMaskToggles state={state} saving={saving} onPersist={onPersist} />

      <div className="space-y-1.5">
        <Label htmlFor="share-passcode" className="text-xs text-muted-foreground inline-flex items-center gap-1">
          <LockIcon className="size-3" />
          {state.hasPasscode ? t("passcodeActive") : t("passcodeOff")}
        </Label>
        <div className="flex gap-1.5">
          <Input
            id="share-passcode"
            type="password"
            value={passcodeInput}
            onChange={(e) => { setPasscodeInput(e.target.value); }}
            placeholder={state.hasPasscode ? t("passcodePlaceholderNew") : t("passcodePlaceholderSet")}
            className="h-8 text-xs"
          />
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={saving || passcodeInput.trim().length < 4}
            onClick={() => { void onPersist({}, "set", passcodeInput).then(() => { setPasscodeInput(""); }); }}
          >
            {t("passcodeSetBtn")}
          </Button>
          {state.hasPasscode ? (
            <Button type="button" size="xs" variant="ghost" disabled={saving} onClick={() => { void onPersist({}, "clear"); }}>
              {t("clear")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="share-expiry" className="text-xs text-muted-foreground">{t("expiryLabel")}</Label>
        <div className="flex gap-1.5">
          <Input
            id="share-expiry"
            type="date"
            value={state.expiresAt ? state.expiresAt.slice(0, 10) : ""}
            onChange={(e) => {
              const val = e.target.value;
              void onPersist({ expiresAt: val ? `${val}T23:59:59.000Z` : "" });
            }}
            className="h-8 text-xs"
          />
          {state.expiresAt ? (
            <Button type="button" size="xs" variant="ghost" disabled={saving} onClick={() => { void onPersist({ expiresAt: "" }); }}>
              {t("remove")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2">
        <div>
          <p className="font-medium text-foreground">{t("enableReviewLink")}</p>
          <p className="text-[11px] text-muted-foreground">{t("enableReviewDesc")}</p>
        </div>
        <Switch checked={state.reviewEnabled} disabled={saving} onCheckedChange={(v) => { void onPersist({ reviewEnabled: v }); }} />
      </div>

      {reviewUrl ? <ReviewLinkCard reviewUrl={reviewUrl} notes={state.reviewNotes} onDeleteNote={onDeleteNote} /> : null}
    </div>
  );
}

export function SharePrivacyPanel({
  resumeId,
  shareUrl,
}: {
  resumeId: string;
  shareUrl: string;
}): React.JSX.Element {
  const t = useTranslations("share");
  const [expanded, setExpanded] = useState(false);
  const [state, setState] = useState<SharePrivacyClientState | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!expanded || state !== null) return;
    void getSharePrivacyState(resumeId).then((res) => {
      if (res.ok) setState(res.state);
    });
  }, [expanded, resumeId, state]);

  const persist = async (
    patch: Partial<SharePrivacyClientState>,
    passcodeAction: "keep" | "set" | "clear" = "keep",
    newPasscode?: string,
  ): Promise<void> => {
    if (!state) return;
    const next = { ...state, ...patch };
    setSaving(true);
    try {
      const res = await updateSharePrivacyAction(resumeId, {
        hideEmail: next.hideEmail,
        hidePhone: next.hidePhone,
        hideLocation: next.hideLocation,
        passcodeAction,
        newPasscode,
        expiresAt: next.expiresAt,
        reviewEnabled: next.reviewEnabled,
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error });
        return;
      }
      setState(res.state);
      toastManager.add({ type: "success", title: t("privacyUpdated") });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = (noteId: string): void => {
    void deleteReviewNoteAction(resumeId, noteId).then((res) => {
      if (!res.ok) {
        toastManager.add({ type: "error", title: res.error ?? t("deleteNoteError") });
        return;
      }
      setState((prev) =>
        prev ? { ...prev, reviewNotes: prev.reviewNotes.filter((n) => n.id !== noteId) } : prev,
      );
    });
  };

  return (
    <div className="rounded-lg border border-border bg-muted/25 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <ShieldIcon className="size-3.5 text-primary" />
          {t("privacyHeading")}
        </span>
        <Button type="button" size="xs" variant="outline" onClick={() => { setExpanded((v) => !v); }}>
          {expanded ? t("hide") : t("configure")}
        </Button>
      </div>
      {expanded && state ? (
        <PrivacyFieldsBody state={state} saving={saving} shareUrl={shareUrl} onPersist={persist} onDeleteNote={handleDeleteNote} />
      ) : null}
    </div>
  );
}
