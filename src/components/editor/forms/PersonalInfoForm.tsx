"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDownIcon, LinkIcon, MailIcon, MapPinIcon, PhoneIcon, TrashIcon } from "lucide-react";
import { useResumeStore, createDefaultItem } from "@/stores/useResumeStore";
import { getItemTypeLabel, isLinkItem, isStringItem } from "@/lib/resume-helpers";
import { RESUME_LIMITS } from "@/constants/limits";
import type { Item, ItemType } from "@/types/resume";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const CONTACT_TYPES: { type: ItemType; label: string; icon: React.ReactNode }[] = [
  { type: "phone", label: "Phone", icon: <PhoneIcon className="size-3.5" /> },
  { type: "email", label: "Email", icon: <MailIcon className="size-3.5" /> },
  { type: "location", label: "Location", icon: <MapPinIcon className="size-3.5" /> },
  { type: "link", label: "Link", icon: <LinkIcon className="size-3.5" /> },
];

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
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Link</Label>
          <button
            type="button"
            onClick={() => {
              onRemove(item.id);
            }}
            className="text-muted-foreground hover:text-destructive transition-colors"
          >
            <TrashIcon className="size-3.5" />
          </button>
        </div>
        <Input
          value={item.value.label}
          onChange={(e) => {
            onLinkChange(item.id, "label", e.target.value);
          }}
          onFocus={onFocus}
          placeholder="Label"
          maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
        />
        <Input
          value={item.value.url}
          onChange={(e) => {
            onLinkChange(item.id, "url", e.target.value);
          }}
          onFocus={onFocus}
          placeholder="https://..."
          maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
        />
      </div>
    );
  }

  if (!isStringItem(item)) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={item.id}>{getItemTypeLabel(item.type, t)}</Label>
        <button
          type="button"
          onClick={() => {
            onRemove(item.id);
          }}
          className="text-muted-foreground hover:text-destructive transition-colors"
        >
          <TrashIcon className="size-3.5" />
        </button>
      </div>
      <Input
        id={item.id}
        value={item.value}
        onChange={(e) => {
          onDetailChange(item.id, e.target.value);
        }}
        onFocus={onFocus}
        placeholder={getItemTypeLabel(item.type, t)}
        maxLength={RESUME_LIMITS.MAX_TEXT_FIELD}
      />
    </div>
  );
}

function ContactAddBar({ onAdd }: { onAdd: (type: ItemType) => void }): React.JSX.Element {
  return (
    <div className="flex items-center justify-center gap-1 pt-2">
      {CONTACT_TYPES.map((ct) => (
        <button
          key={ct.type}
          type="button"
          onClick={() => { onAdd(ct.type); }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {ct.icon}
          {ct.label}
        </button>
      ))}
    </div>
  );
}

export function PersonalInfoForm(): React.JSX.Element {
  const [collapsed, setCollapsed] = useState(true);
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
    <Card className="t-acc" data-open={!collapsed ? "true" : "false"}>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Personal Information</CardTitle>
          <Button variant="ghost" size="icon-sm" onClick={() => { setCollapsed((prev) => !prev); }}>
            <span className="t-acc-chevron"><ChevronDownIcon className="size-4" /></span>
          </Button>
        </div>
      </CardHeader>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">
          <CardContent className="space-y-3 p-3 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs text-muted-foreground">Full Name</Label>
              <Input
                id="fullName"
                value={personal.fullName}
                onChange={(e) => { updatePersonal({ fullName: e.target.value }); }}
                onFocus={clearActiveSection}
                placeholder={t("placeholders.fullName")}
                maxLength={RESUME_LIMITS.MAX_FULL_NAME}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobTitle" className="text-xs text-muted-foreground">Job Title</Label>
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
                onRemove={(itemId) => {
                  updatePersonal({ details: personal.details.filter((entry) => entry.id !== itemId) });
                }}
                onFocus={clearActiveSection}
              />
            ))}

            {personal.details.length < RESUME_LIMITS.MAX_PERSONAL_DETAILS ? (
              <ContactAddBar
                onAdd={(type) => { updatePersonal({ details: [...personal.details, createDefaultItem(type)] }); }}
              />
            ) : null}
          </CardContent>
        </div>
      </div>
    </Card>
  );
}
