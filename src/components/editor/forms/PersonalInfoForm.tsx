"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  CameraIcon,
  ChevronDownIcon,
  LinkIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  TrashIcon,
  XIcon,
} from "lucide-react";
import { useResumeStore, createDefaultItem } from "@/stores/useResumeStore";
import { getItemTypeLabel, isLinkItem, isStringItem } from "@/lib/resume-helpers";
import { RESUME_LIMITS } from "@/constants/limits";
import type { Item, ItemType } from "@/types/resume";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastManager } from "@/components/ui/toast";
import { SavedProfileBar } from "./SavedProfileBar";

const CONTACT_TYPES: { type: ItemType; labelKey: "phone" | "email" | "location" | "link"; icon: React.ReactNode }[] = [
  { type: "phone", labelKey: "phone", icon: <PhoneIcon className="size-3.5" /> },
  { type: "email", labelKey: "email", icon: <MailIcon className="size-3.5" /> },
  { type: "location", labelKey: "location", icon: <MapPinIcon className="size-3.5" /> },
  { type: "link", labelKey: "link", icon: <LinkIcon className="size-3.5" /> },
];

async function resizeAvatarImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 240;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;
  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

function AvatarUploadRow({
  avatar,
  onChange,
}: {
  avatar: string | undefined;
  onChange: (nextAvatar: string | undefined) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toastManager.add({ type: "error", title: t("photoSizeError") });
      return;
    }
    try {
      const dataUrl = await resizeAvatarImage(file);
      onChange(dataUrl);
    } catch {
      toastManager.add({ type: "error", title: t("photoProcessError") });
    }
  };

  return (
    <div className="flex items-center gap-3 pb-1">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => { void handleFile(e); }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => { fileRef.current?.click(); }}
        className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/50 text-muted-foreground hover:border-primary/60 hover:text-foreground transition-colors"
        title={t("uploadPhotoTitle")}
      >
        {avatar ? (
          <img src={avatar} alt={t("photoAlt")} className="size-full object-cover" />
        ) : (
          <CameraIcon className="size-4" />
        )}
      </button>
      <div className="min-w-0 flex-1 text-xs">
        <div className="font-medium text-foreground">{t("photoLabel")}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <button
            type="button"
            onClick={() => { fileRef.current?.click(); }}
            className="text-primary hover:underline"
          >
            {avatar ? t("replacePhoto") : t("uploadPhoto")}
          </button>
          {avatar ? (
            <button
              type="button"
              onClick={() => { onChange(undefined); }}
              className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-destructive transition-colors"
            >
              <XIcon className="size-3" />
              {t("remove")}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function PersonalDetailRow({
  item,
  t,
  onDetailChange,
  onLinkChange,
  onRemove,
  onFocus,
}: {
  item: Item;
  t: (key: string) => string;
  onDetailChange: (itemId: string, value: string) => void;
  onLinkChange: (itemId: string, field: "label" | "url", value: string) => void;
  onRemove: (itemId: string) => void;
  onFocus: () => void;
}): React.JSX.Element | null {
  if (isLinkItem(item)) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">{t("formEditor.link")}</Label>
          <button type="button" onClick={() => { onRemove(item.id); }} className="text-muted-foreground hover:text-destructive transition-colors">
            <TrashIcon className="size-3.5" />
          </button>
        </div>
        <Input value={item.value.label} onChange={(e) => { onLinkChange(item.id, "label", e.target.value); }} onFocus={onFocus} placeholder={t("formEditor.labelPlaceholder")} maxLength={RESUME_LIMITS.MAX_TEXT_FIELD} />
        <Input value={item.value.url} onChange={(e) => { onLinkChange(item.id, "url", e.target.value); }} onFocus={onFocus} placeholder={t("placeholders.linkUrl")} maxLength={RESUME_LIMITS.MAX_TEXT_FIELD} />
      </div>
    );
  }
  if (!isStringItem(item)) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor={item.id} className="text-xs text-muted-foreground">{getItemTypeLabel(item.type, t)}</Label>
        <button type="button" onClick={() => { onRemove(item.id); }} className="text-muted-foreground hover:text-destructive transition-colors">
          <TrashIcon className="size-3.5" />
        </button>
      </div>
      <Input id={item.id} value={item.value} onChange={(e) => { onDetailChange(item.id, e.target.value); }} onFocus={onFocus} placeholder={getItemTypeLabel(item.type, t)} maxLength={RESUME_LIMITS.MAX_TEXT_FIELD} />
    </div>
  );
}

function ContactAddBar({ onAdd }: { onAdd: (type: ItemType) => void }): React.JSX.Element {
  const t = useTranslations("editor.formEditor");
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 pt-2">
      {CONTACT_TYPES.map((ct) => (
        <button
          key={ct.type}
          type="button"
          onClick={() => { onAdd(ct.type); }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {ct.icon}
          {t(ct.labelKey)}
        </button>
      ))}
    </div>
  );
}

function usePersonalFocus(nameRef: React.RefObject<HTMLInputElement | null>): {
  collapsed: boolean;
  toggleCollapsed: () => void;
} {
  const [collapsed, setCollapsed] = useState(false);
  const focusRequest = useResumeStore((state) => state.focusRequest);
  const [seenNonce, setSeenNonce] = useState(0);

  if (focusRequest?.target === "personal" && focusRequest.nonce !== seenNonce) {
    setSeenNonce(focusRequest.nonce);
    if (collapsed) setCollapsed(false);
  }

  useEffect(() => {
    if (focusRequest?.target !== "personal") return;
    requestAnimationFrame(() => {
      nameRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      nameRef.current?.focus({ preventScroll: true });
    });
  }, [focusRequest, nameRef]);

  return { collapsed, toggleCollapsed: () => { setCollapsed((prev) => !prev); } };
}

export function PersonalInfoForm({
  enableSavedProfile = false,
}: {
  enableSavedProfile?: boolean;
} = {}): React.JSX.Element {
  const nameRef = useRef<HTMLInputElement>(null);
  const { collapsed, toggleCollapsed } = usePersonalFocus(nameRef);
  const t = useTranslations("editor");
  const personal = useResumeStore((state) => state.resume.personal);
  const updatePersonal = useResumeStore((state) => state.updatePersonal);
  const setActiveSectionId = useResumeStore((state) => state.setActiveSectionId);

  const handleDetailChange = (itemId: string, newValue: string): void => {
    updatePersonal({
      details: personal.details.map((item) =>
        item.id === itemId && isStringItem(item) ? { ...item, value: newValue } : item,
      ),
    });
  };

  const handleLinkDetailChange = (itemId: string, field: "label" | "url", newValue: string): void => {
    updatePersonal({
      details: personal.details.map((item) =>
        item.id === itemId && isLinkItem(item)
          ? { ...item, value: { ...item.value, [field]: newValue } }
          : item,
      ),
    });
  };

  const clearActiveSection = (): void => { setActiveSectionId(null); };

  return (
    <Card className="t-acc min-w-0 overflow-hidden" data-open={!collapsed ? "true" : "false"}>
      <CardHeader className="py-3 px-4">
        <button type="button" onClick={toggleCollapsed} className="flex w-full items-center justify-between text-start">
          <CardTitle className="text-sm font-semibold">{t("formEditor.personal")}</CardTitle>
          <span className="t-acc-chevron text-muted-foreground"><ChevronDownIcon className="size-4" /></span>
        </button>
      </CardHeader>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">
          <CardContent className="space-y-3 p-3 pt-2">
            <AvatarUploadRow
              avatar={personal.avatar}
              onChange={(nextAvatar) => { updatePersonal(nextAvatar ? { avatar: nextAvatar } : { avatar: "" }); }}
            />
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs text-muted-foreground">{t("formEditor.fullNameLabel")}</Label>
              <Input
                ref={nameRef}
                id="fullName"
                value={personal.fullName}
                onChange={(e) => { updatePersonal({ fullName: e.target.value }); }}
                onFocus={clearActiveSection}
                placeholder={t("placeholders.fullName")}
                maxLength={RESUME_LIMITS.MAX_FULL_NAME}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jobTitle" className="text-xs text-muted-foreground">{t("formEditor.jobTitleLabel")}</Label>
              <Input
                id="jobTitle"
                value={personal.jobTitle ?? ""}
                onChange={(e) => { updatePersonal({ jobTitle: e.target.value }); }}
                onFocus={clearActiveSection}
                placeholder={t("placeholders.jobTitle")}
                maxLength={RESUME_LIMITS.MAX_JOB_TITLE}
              />
            </div>
            {personal.details.map((item) => (
              <PersonalDetailRow
                key={item.id}
                item={item}
                t={t}
                onDetailChange={handleDetailChange}
                onLinkChange={handleLinkDetailChange}
                onRemove={(itemId) => { updatePersonal({ details: personal.details.filter((entry) => entry.id !== itemId) }); }}
                onFocus={clearActiveSection}
              />
            ))}
            {personal.details.length < RESUME_LIMITS.MAX_PERSONAL_DETAILS ? (
              <ContactAddBar onAdd={(type) => { updatePersonal({ details: [...personal.details, createDefaultItem(type)] }); }} />
            ) : null}
            {enableSavedProfile ? <SavedProfileBar /> : null}
          </CardContent>
        </div>
      </div>
    </Card>
  );
}
