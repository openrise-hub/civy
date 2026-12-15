"use client";

import type React from "react";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Contact, Link2, Mail, MapPin, Phone, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { toastManager } from "@/components/ui/toast";
import { RESUME_LIMITS } from "@/constants/limits";
import { isLinkItem, isStringItem } from "@/lib/resume-helpers";
import { isPersonalProfileEmpty } from "@/lib/profile/personal-profile";
import {
  getSavedPersonalProfile,
  saveSavedPersonalProfile,
} from "@/lib/profile/personal-profile-actions";
import type { Item, PersonalInfo } from "@/types/resume";

type ContactKind = "phone" | "email" | "location" | "link";

const CONTACT_BUTTONS: {
  type: ContactKind;
  labelKey: "addPhone" | "addEmail" | "addLocation" | "addLink";
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { type: "phone", labelKey: "addPhone", icon: Phone },
  { type: "email", labelKey: "addEmail", icon: Mail },
  { type: "location", labelKey: "addLocation", icon: MapPin },
  { type: "link", labelKey: "addLink", icon: Link2 },
];

const DETAIL_LABEL_KEY: Record<ContactKind, "addPhone" | "addEmail" | "addLocation" | "addLink"> = {
  phone: "addPhone",
  email: "addEmail",
  location: "addLocation",
  link: "addLink",
};

function createDetailItem(type: ContactKind): Item {
  const id = crypto.randomUUID();
  if (type === "link") {
    return { id, visible: true, type: "link", value: { label: "", url: "" } };
  }
  return { id, visible: true, type, value: "" };
}

function DetailRow({
  item,
  disabled,
  onStringChange,
  onLinkChange,
  onRemove,
}: {
  item: Item;
  disabled: boolean;
  onStringChange: (id: string, value: string) => void;
  onLinkChange: (id: string, field: "label" | "url", value: string) => void;
  onRemove: (id: string) => void;
}): React.JSX.Element | null {
  const t = useTranslations("settings.personalProfileCard");

  if (isLinkItem(item)) {
    return (
      <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/30 p-2.5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center">
        <Input
          value={item.value.label}
          onChange={(e) => { onLinkChange(item.id, "label", e.target.value); }}
          placeholder={t("linkLabelPlaceholder")}
          maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
          disabled={disabled}
        />
        <Input
          value={item.value.url}
          onChange={(e) => { onLinkChange(item.id, "url", e.target.value); }}
          placeholder={t("linkUrlPlaceholder")}
          maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
          disabled={disabled}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => { onRemove(item.id); }}
          disabled={disabled}
          aria-label={t("removeDetailAria")}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    );
  }

  if (!isStringItem(item)) return null;
  const kind: ContactKind =
    item.type === "phone" || item.type === "email" || item.type === "location"
      ? item.type
      : "location";

  return (
    <div className="flex items-center gap-2">
      <Input
        value={item.value}
        onChange={(e) => { onStringChange(item.id, e.target.value); }}
        placeholder={t(DETAIL_LABEL_KEY[kind])}
        maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
        disabled={disabled}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => { onRemove(item.id); }}
        disabled={disabled}
        aria-label={t("removeDetailAria")}
        className="shrink-0 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );
}

function DetailAddButtons({
  disabled,
  onAdd,
}: {
  disabled: boolean;
  onAdd: (type: ContactKind) => void;
}): React.JSX.Element {
  const t = useTranslations("settings.personalProfileCard");
  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {CONTACT_BUTTONS.map((entry) => {
        const Icon = entry.icon;
        return (
          <Button
            key={entry.type}
            type="button"
            variant="outline"
            size="xs"
            disabled={disabled}
            onClick={() => { onAdd(entry.type); }}
          >
            <Icon className="size-3.5" />
            <span>{t(entry.labelKey)}</span>
          </Button>
        );
      })}
    </div>
  );
}

function usePersonalProfileDraft(
  t: ReturnType<typeof useTranslations<"settings.personalProfileCard">>,
) {
  const [draft, setDraft] = useState<PersonalInfo>({ fullName: "", details: [] });
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    void getSavedPersonalProfile().then((saved) => {
      if (cancelled) return;
      if (saved) setDraft(saved);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const updateStringDetail = (id: string, value: string): void => {
    setDraft((prev) => ({
      ...prev,
      details: prev.details.map((item) =>
        item.id === id && isStringItem(item) ? { ...item, value } : item,
      ),
    }));
  };

  const updateLinkDetail = (id: string, field: "label" | "url", value: string): void => {
    setDraft((prev) => ({
      ...prev,
      details: prev.details.map((item) =>
        item.id === id && isLinkItem(item)
          ? { ...item, value: { ...item.value, [field]: value } }
          : item,
      ),
    }));
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const result = await saveSavedPersonalProfile(draft);
      if (result.error || !result.profile) {
        toastManager.add({ type: "error", title: t("invalidToast") });
        return;
      }
      setDraft(result.profile);
      toastManager.add({ type: "success", title: t("savedToast") });
    });
  };

  return {
    draft,
    setDraft,
    pending,
    disabled: loading || pending,
    empty: isPersonalProfileEmpty(draft),
    atLimit: draft.details.length >= RESUME_LIMITS.MAX_PERSONAL_DETAILS,
    updateStringDetail,
    updateLinkDetail,
    handleSubmit,
  };
}

export function PersonalProfileCard(): React.JSX.Element {
  const t = useTranslations("settings.personalProfileCard");
  const {
    draft,
    setDraft,
    pending,
    disabled,
    empty,
    atLimit,
    updateStringDetail,
    updateLinkDetail,
    handleSubmit,
  } = usePersonalProfileDraft(t);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Contact className="size-5 text-muted-foreground" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <Field>
            <FieldLabel>{t("fullName")}</FieldLabel>
            <Input
              value={draft.fullName}
              onChange={(e) => { setDraft((prev) => ({ ...prev, fullName: e.target.value })); }}
              placeholder={t("fullNamePlaceholder")}
              maxLength={RESUME_LIMITS.MAX_FULL_NAME}
              disabled={disabled}
            />
          </Field>
          <Field>
            <FieldLabel>{t("jobTitle")}</FieldLabel>
            <Input
              value={draft.jobTitle ?? ""}
              onChange={(e) => { setDraft((prev) => ({ ...prev, jobTitle: e.target.value })); }}
              placeholder={t("jobTitlePlaceholder")}
              maxLength={RESUME_LIMITS.MAX_JOB_TITLE}
              disabled={disabled}
            />
          </Field>
          <div className="space-y-2">
            <FieldLabel>{t("contactDetails")}</FieldLabel>
            {draft.details.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("emptyHint")}</p>
            ) : null}
            <div className="space-y-2">
              {draft.details.map((item) => (
                <DetailRow
                  key={item.id}
                  item={item}
                  disabled={disabled}
                  onStringChange={updateStringDetail}
                  onLinkChange={updateLinkDetail}
                  onRemove={(id) => {
                    setDraft((prev) => ({
                      ...prev,
                      details: prev.details.filter((entry) => entry.id !== id),
                    }));
                  }}
                />
              ))}
            </div>
            {!atLimit ? (
              <DetailAddButtons
                disabled={disabled}
                onAdd={(type) => {
                  setDraft((prev) => ({
                    ...prev,
                    details: [...prev.details, createDetailItem(type)],
                  }));
                }}
              />
            ) : null}
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={disabled || empty}>
            {pending ? t("saving") : t("saveButton")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
