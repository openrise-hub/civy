"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { Palette } from "lucide-react";
import { ALL_TEMPLATES } from "@/constants/limits";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { OrgBrandKit } from "@/lib/organizations/org-schema";

function BrandKitGridFields({
  brandKit,
  disabled,
  onPatch,
}: {
  brandKit: OrgBrandKit;
  disabled: boolean;
  onPatch: (patch: Partial<OrgBrandKit>) => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.brandKit");
  const tTpl = useTranslations("templates.names");

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <Field>
        <FieldLabel>{t("displayNameLabel")}</FieldLabel>
        <Input
          value={brandKit.displayName}
          disabled={disabled}
          onChange={(e) => { onPatch({ displayName: e.target.value }); }}
          placeholder={t("displayNamePlaceholder")}
          maxLength={100}
        />
      </Field>
      <Field>
        <FieldLabel>{t("accentColorLabel")}</FieldLabel>
        <div className="flex items-center gap-2">
          <span
            className="size-8 shrink-0 rounded-md border border-border"
            style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(brandKit.accentColor) ? brandKit.accentColor : "#10B981" }}
          />
          <Input
            value={brandKit.accentColor}
            disabled={disabled}
            onChange={(e) => { onPatch({ accentColor: e.target.value }); }}
            placeholder="#0F766E"
            maxLength={7}
          />
        </div>
      </Field>
      <Field>
        <FieldLabel>{t("logoUrlLabel")}</FieldLabel>
        <Input
          value={brandKit.logoUrl}
          disabled={disabled}
          onChange={(e) => { onPatch({ logoUrl: e.target.value }); }}
          placeholder="https://cdn.example.com/logo.png"
          maxLength={500}
        />
      </Field>
      <Field>
        <FieldLabel>{t("templateLabel")}</FieldLabel>
        <Select
          value={brandKit.defaultTemplate || "__none__"}
          onValueChange={(val: string | null) => { onPatch({ defaultTemplate: !val || val === "__none__" ? "" : val }); }}
          modal={false}
          disabled={disabled}
        >
          <SelectTrigger aria-label={t("templateLabel")}>
            <SelectValue>{brandKit.defaultTemplate ? tTpl(brandKit.defaultTemplate) : t("templateDefault")}</SelectValue>
          </SelectTrigger>
          <SelectPopup>
            <SelectItem value="__none__">{t("templateDefault")}</SelectItem>
            {ALL_TEMPLATES.map((tpl) => (
              <SelectItem key={tpl} value={tpl}>{tTpl(tpl)}</SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </Field>
    </div>
  );
}

export function OrgBrandKitCard({
  brandKit,
  canEdit,
  saving,
  onPatch,
  onSave,
}: {
  brandKit: OrgBrandKit;
  canEdit: boolean;
  saving: boolean;
  onPatch: (patch: Partial<OrgBrandKit>) => void;
  onSave: () => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.brandKit");
  const disabled = !canEdit || saving;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Palette className="size-4 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <BrandKitGridFields brandKit={brandKit} disabled={disabled} onPatch={onPatch} />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t("headerNoteLabel")}</FieldLabel>
            <Input
              value={brandKit.headerNote}
              disabled={disabled}
              onChange={(e) => { onPatch({ headerNote: e.target.value }); }}
              placeholder={t("headerNotePlaceholder")}
              maxLength={140}
            />
          </Field>
          <Field>
            <FieldLabel>{t("footerTextLabel")}</FieldLabel>
            <Input
              value={brandKit.footerText}
              disabled={disabled}
              onChange={(e) => { onPatch({ footerText: e.target.value }); }}
              placeholder={t("footerTextPlaceholder")}
              maxLength={160}
            />
          </Field>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-xs">
          <div>
            <p className="font-medium text-foreground">{t("hideBrandingLabel")}</p>
            <p className="text-[11px] text-muted-foreground">{t("hideBrandingDesc")}</p>
          </div>
          <Switch
            checked={brandKit.hideCivyBranding}
            disabled={disabled}
            onCheckedChange={(v) => { onPatch({ hideCivyBranding: v }); }}
          />
        </label>
      </CardContent>

      {canEdit ? (
        <CardFooter className="border-t border-border pt-4">
          <Button type="button" size="sm" onClick={onSave} disabled={saving}>
            {saving ? t("saving") : t("saveButton")}
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  );
}
