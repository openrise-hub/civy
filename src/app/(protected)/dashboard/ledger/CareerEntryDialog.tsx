"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toastManager } from "@/components/ui/toast";
import { saveCareerEntryAction } from "@/lib/ledger/ledger-actions";
import {
  CAREER_ENTRY_KINDS,
  type CareerEntry,
  type CareerEntryKind,
} from "@/lib/ledger/ledger-schema";

interface CareerEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialEntry: CareerEntry | null;
  onSaved: (entry: CareerEntry) => void;
}

interface EntryDraft {
  kind: CareerEntryKind;
  title: string;
  organization: string;
  dateStart: string;
  dateEnd: string;
  baseDescription: string;
  tagsText: string;
  metricsText: string;
}

const EMPTY_ENTRY_DRAFT: EntryDraft = {
  kind: "role",
  title: "",
  organization: "",
  dateStart: "",
  dateEnd: "",
  baseDescription: "",
  tagsText: "",
  metricsText: "",
};

function buildInitialDraft(entry: CareerEntry | null): EntryDraft {
  if (!entry) return EMPTY_ENTRY_DRAFT;
  return {
    kind: entry.kind,
    title: entry.title,
    organization: entry.organization,
    dateStart: entry.dateStart,
    dateEnd: entry.dateEnd,
    baseDescription: entry.baseDescription,
    tagsText: entry.tags.join(", "),
    metricsText: entry.metrics.join("\n"),
  };
}

function EntryDetailFields({
  draft,
  onPatch,
}: {
  draft: EntryDraft;
  onPatch: (patch: Partial<EntryDraft>) => void;
}): React.JSX.Element {
  const t = useTranslations("ledger.entryDialog");

  return (
    <>
      <Field>
        <FieldLabel>{t("descriptionLabel")}</FieldLabel>
        <textarea
          rows={4}
          value={draft.baseDescription}
          onChange={(e) => { onPatch({ baseDescription: e.target.value }); }}
          placeholder={t("descriptionPlaceholder")}
          maxLength={6000}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/24"
        />
      </Field>

      <Field>
        <FieldLabel>{t("metricsLabel")}</FieldLabel>
        <textarea
          rows={2}
          value={draft.metricsText}
          onChange={(e) => { onPatch({ metricsText: e.target.value }); }}
          placeholder={t("metricsPlaceholder")}
          maxLength={2000}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/24"
        />
      </Field>

      <Field>
        <FieldLabel>{t("tagsLabel")}</FieldLabel>
        <Input
          value={draft.tagsText}
          onChange={(e) => { onPatch({ tagsText: e.target.value }); }}
          placeholder={t("tagsPlaceholder")}
          maxLength={400}
        />
      </Field>
    </>
  );
}

function EntryFormFields({
  draft,
  onPatch,
}: {
  draft: EntryDraft;
  onPatch: (patch: Partial<EntryDraft>) => void;
}): React.JSX.Element {
  const t = useTranslations("ledger.entryDialog");
  const tKinds = useTranslations("ledger.kinds");

  return (
    <div className="space-y-3.5">
      <Field>
        <FieldLabel>{t("kindLabel")}</FieldLabel>
        <Select
          value={draft.kind}
          onValueChange={(val: CareerEntryKind | null) => { if (val) onPatch({ kind: val }); }}
          modal={false}
        >
          <SelectTrigger aria-label={t("kindLabel")}>
            <SelectValue>{tKinds(draft.kind)}</SelectValue>
          </SelectTrigger>
          <SelectPopup>
            {CAREER_ENTRY_KINDS.map((kind) => (
              <SelectItem key={kind} value={kind}>
                {tKinds(kind)}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </Field>

      <Field>
        <FieldLabel>{t("titleLabel")}</FieldLabel>
        <Input
          value={draft.title}
          onChange={(e) => { onPatch({ title: e.target.value }); }}
          placeholder={t("titlePlaceholder")}
          maxLength={160}
          required
        />
      </Field>

      <Field>
        <FieldLabel>{t("organizationLabel")}</FieldLabel>
        <Input
          value={draft.organization}
          onChange={(e) => { onPatch({ organization: e.target.value }); }}
          placeholder={t("organizationPlaceholder")}
          maxLength={160}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>{t("dateStartLabel")}</FieldLabel>
          <Input
            value={draft.dateStart}
            onChange={(e) => { onPatch({ dateStart: e.target.value }); }}
            placeholder={t("dateStartPlaceholder")}
            maxLength={40}
          />
        </Field>
        <Field>
          <FieldLabel>{t("dateEndLabel")}</FieldLabel>
          <Input
            value={draft.dateEnd}
            onChange={(e) => { onPatch({ dateEnd: e.target.value }); }}
            placeholder={t("dateEndPlaceholder")}
            maxLength={40}
          />
        </Field>
      </div>

      <EntryDetailFields draft={draft} onPatch={onPatch} />
    </div>
  );
}

export function CareerEntryDialog({
  open,
  onOpenChange,
  initialEntry,
  onSaved,
}: CareerEntryDialogProps): React.JSX.Element {
  const t = useTranslations("ledger.entryDialog");
  const [draft, setDraft] = useState<EntryDraft>(() => buildInitialDraft(initialEntry));
  const [pending, startTransition] = useTransition();

  const handleSave = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    startTransition(async () => {
      const tags = draft.tagsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 30);
      const metrics = draft.metricsText.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 20);
      const res = await saveCareerEntryAction({
        ...(initialEntry ? { id: initialEntry.id } : {}),
        kind: draft.kind,
        title: draft.title.trim(),
        organization: draft.organization.trim(),
        dateStart: draft.dateStart.trim(),
        dateEnd: draft.dateEnd.trim(),
        baseDescription: draft.baseDescription.trim(),
        tags,
        metrics,
      });
      if (!res.ok) {
        toastManager.add({ type: "error", title: t("saveError") });
        return;
      }
      onSaved(res.entry);
      onOpenChange(false);
      toastManager.add({ type: "success", title: t("savedToast") });
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-lg max-h-[85dvh]">
        <DialogHeader>
          <DialogTitle>{initialEntry ? t("editTitle") : t("addTitle")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
          <DialogPanel>
            <EntryFormFields
              draft={draft}
              onPatch={(patch) => { setDraft((prev) => ({ ...prev, ...patch })); }}
            />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onOpenChange(false); }}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={pending || !draft.title.trim()}>
              {pending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
