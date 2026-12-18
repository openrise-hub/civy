"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toastManager } from "@/components/ui/toast";
import { createOrganizationAction } from "@/lib/organizations/org-actions";
import { ORG_MODES, normalizeOrgSlug, type OrgMode } from "@/lib/organizations/org-schema";
import type { UserOrganization } from "@/lib/organizations/org-store";

interface CreateOrgFieldsProps {
  mode: OrgMode;
  name: string;
  slug: string;
  allowedDomain: string;
  onModeChange: (value: OrgMode) => void;
  onNameChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onDomainChange: (value: string) => void;
}

function CreateOrgFields({
  mode,
  name,
  slug,
  allowedDomain,
  onModeChange,
  onNameChange,
  onSlugChange,
  onDomainChange,
}: CreateOrgFieldsProps): React.JSX.Element {
  const t = useTranslations("organizations.createDialog");
  const tModes = useTranslations("organizations.modes");

  return (
    <div className="space-y-3.5">
      <Field>
        <FieldLabel>{t("modeLabel")}</FieldLabel>
        <Select
          value={mode}
          onValueChange={(val: OrgMode | null) => { if (val) onModeChange(val); }}
          modal={false}
        >
          <SelectTrigger aria-label={t("modeLabel")}>
            <SelectValue>{tModes(mode)}</SelectValue>
          </SelectTrigger>
          <SelectPopup>
            {ORG_MODES.map((m) => (
              <SelectItem key={m} value={m}>{tModes(m)}</SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </Field>
      <Field>
        <FieldLabel>{t("nameLabel")}</FieldLabel>
        <Input
          required
          value={name}
          onChange={(e) => { onNameChange(e.target.value); }}
          placeholder={t("namePlaceholder")}
          maxLength={120}
        />
      </Field>
      <Field>
        <FieldLabel>{t("slugLabel")}</FieldLabel>
        <Input
          required
          value={slug}
          onChange={(e) => { onSlugChange(e.target.value); }}
          placeholder="talent-partners"
          maxLength={48}
        />
      </Field>
      <Field>
        <FieldLabel>{t("domainLabel")}</FieldLabel>
        <Input
          value={allowedDomain}
          onChange={(e) => { onDomainChange(e.target.value); }}
          placeholder={t("domainPlaceholder")}
          maxLength={120}
        />
      </Field>
    </div>
  );
}

export function CreateOrgDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (org: UserOrganization) => void;
}): React.JSX.Element {
  const t = useTranslations("organizations.createDialog");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [mode, setMode] = useState<OrgMode>("agency");
  const [allowedDomain, setAllowedDomain] = useState("");
  const [pending, startTransition] = useTransition();

  const handleNameChange = (value: string): void => {
    setName(value);
    if (!slugEdited) setSlug(normalizeOrgSlug(value));
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createOrganizationAction({ name, slug, mode, allowedDomain });
      if (!res.ok) {
        const msg = res.error === "slugTaken" ? t("errorSlugTaken") : t("errorCreate");
        toastManager.add({ type: "error", title: msg });
        return;
      }
      onCreated(res.org);
      setName("");
      setSlug("");
      setSlugEdited(false);
      setAllowedDomain("");
      onOpenChange(false);
      toastManager.add({ type: "success", title: t("createdToast") });
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            <span>{t("title")}</span>
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col">
          <DialogPanel>
            <CreateOrgFields
              mode={mode}
              name={name}
              slug={slug}
              allowedDomain={allowedDomain}
              onModeChange={setMode}
              onNameChange={handleNameChange}
              onSlugChange={(value) => { setSlug(normalizeOrgSlug(value)); setSlugEdited(true); }}
              onDomainChange={setAllowedDomain}
            />
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button type="button" variant="outline" />} disabled={pending}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={pending || name.trim().length < 2 || slug.length < 3}>
              {pending ? t("creating") : t("createButton")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
