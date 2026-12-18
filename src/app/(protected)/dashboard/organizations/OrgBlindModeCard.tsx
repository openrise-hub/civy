"use client";

import type * as React from "react";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { EyeOff } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import {
  formatBlindCandidateName,
  redactBlindInlineText,
} from "@/lib/organizations/brand-and-blind";
import type { BlindModeOptions } from "@/lib/organizations/org-schema";

const SAMPLE_BIO =
  "Worked at Acme Payments (+1 415-555-0199, carlos@acme.dev, https://linkedin.com/in/carlosb). Cut API p95 from 410ms to 85ms (2022 - 2026).";

function BlindToggleRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}): React.JSX.Element {
  return (
    <label className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
      <span className="font-medium text-foreground">{label}</span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

const BLIND_OPTION_ITEMS = [
  { key: "maskLastName", labelKey: "maskLastNameLabel" },
  { key: "maskContactInfo", labelKey: "maskContactLabel" },
  { key: "maskSocialHandles", labelKey: "maskSocialLabel" },
  { key: "maskEmployers", labelKey: "maskEmployersLabel" },
  { key: "stripPhoto", labelKey: "stripPhotoLabel" },
] as const;

function BlindModeToggles({
  blindDefaults,
  disabled,
  onPatch,
}: {
  blindDefaults: BlindModeOptions;
  disabled: boolean;
  onPatch: (patch: Partial<BlindModeOptions>) => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.blindMode");

  return (
    <>
      <BlindToggleRow
        label={t("enableDefaultLabel")}
        checked={blindDefaults.enabled}
        disabled={disabled}
        onChange={(v) => { onPatch({ enabled: v }); }}
      />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {BLIND_OPTION_ITEMS.map(({ key, labelKey }) => (
          <BlindToggleRow
            key={key}
            label={t(labelKey)}
            checked={blindDefaults[key]}
            disabled={disabled}
            onChange={(v) => { onPatch({ [key]: v }); }}
          />
        ))}
      </div>
    </>
  );
}

export function OrgBlindModeCard({
  blindDefaults,
  canEdit,
  saving,
  onPatch,
  onSave,
}: {
  blindDefaults: BlindModeOptions;
  canEdit: boolean;
  saving: boolean;
  onPatch: (patch: Partial<BlindModeOptions>) => void;
  onSave: () => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.blindMode");
  const disabled = !canEdit || saving;

  const preview = useMemo(() => {
    const active = { ...blindDefaults, enabled: true };
    const name = formatBlindCandidateName("Carlos Bolívar", active);
    const bioRaw = active.maskEmployers
      ? SAMPLE_BIO.replace(/Acme Payments/gi, `${active.employerPlaceholder || "Confidential Organization"} #1`)
      : SAMPLE_BIO;
    return { name, bio: redactBlindInlineText(bioRaw, active) };
  }, [blindDefaults]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <EyeOff className="size-4 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <BlindModeToggles blindDefaults={blindDefaults} disabled={disabled} onPatch={onPatch} />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t("aliasLabel")}</FieldLabel>
            <Input
              value={blindDefaults.candidateAlias}
              disabled={disabled}
              onChange={(e) => { onPatch({ candidateAlias: e.target.value }); }}
              placeholder={t("aliasPlaceholder")}
              maxLength={60}
            />
          </Field>
          <Field>
            <FieldLabel>{t("employerPlaceholderLabel")}</FieldLabel>
            <Input
              value={blindDefaults.employerPlaceholder}
              disabled={disabled}
              onChange={(e) => { onPatch({ employerPlaceholder: e.target.value }); }}
              placeholder="Confidential Organization"
              maxLength={60}
            />
          </Field>
        </div>

        <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("previewHeading")}
          </p>
          <p className="text-sm font-semibold text-foreground">{preview.name}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">{preview.bio}</p>
        </div>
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
