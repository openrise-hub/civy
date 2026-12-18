"use client";

import type * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { useTranslations } from "next-intl";
import { DownloadIcon, EyeOff, LoaderIcon } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { toastManager } from "@/components/ui/toast";
import { UniversalPdf } from "@/components/pdf/UniversalPdf";
import { applyOrgPresentation, formatBlindCandidateName } from "@/lib/organizations/brand-and-blind";
import { getUserOrganizationsAction } from "@/lib/organizations/org-actions";
import {
  DEFAULT_BLIND_MODE,
  DEFAULT_BRAND_KIT,
  type BlindModeOptions,
  type OrgBrandKit,
} from "@/lib/organizations/org-schema";
import type { UserOrganization } from "@/lib/organizations/org-store";
import { sanitizePdfFilename } from "@/lib/templates/layout-presets";
import { useResumeStore } from "@/stores/useResumeStore";

function BlindOptionToggles({
  blind,
  onPatchBlind,
}: {
  blind: BlindModeOptions;
  onPatchBlind: (patch: Partial<BlindModeOptions>) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.blindBrand");

  const items: { key: keyof BlindModeOptions; label: string; value: boolean }[] = [
    { key: "maskLastName", label: t("maskLastName"), value: blind.maskLastName },
    { key: "maskContactInfo", label: t("maskContact"), value: blind.maskContactInfo },
    { key: "maskSocialHandles", label: t("maskSocial"), value: blind.maskSocialHandles },
    { key: "maskEmployers", label: t("maskEmployers"), value: blind.maskEmployers },
    { key: "stripPhoto", label: t("stripPhoto"), value: blind.stripPhoto },
  ];

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <label
          key={item.key}
          className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2 text-xs"
        >
          <span>{item.label}</span>
          <Switch
            checked={item.value}
            onCheckedChange={(v) => { onPatchBlind({ [item.key]: v }); }}
          />
        </label>
      ))}
    </div>
  );
}

function useBlindBrandExportState(open: boolean) {
  const [orgs, setOrgs] = useState<UserOrganization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>("__custom__");
  const [blind, setBlind] = useState<BlindModeOptions>({ ...DEFAULT_BLIND_MODE, enabled: true });
  const [brandKit, setBrandKit] = useState<OrgBrandKit>({ ...DEFAULT_BRAND_KIT });

  useEffect(() => {
    if (!open || orgs.length > 0) return;
    void getUserOrganizationsAction().then((res) => {
      if (!res.ok || res.orgs.length === 0) return;
      setOrgs(res.orgs);
      const first = res.orgs[0];
      if (first) {
        setSelectedOrgId(first.id);
        setBrandKit(first.brandKit);
        setBlind({ ...first.blindDefaults, enabled: true });
      }
    });
  }, [open, orgs.length]);

  const selectOrg = (orgId: string): void => {
    setSelectedOrgId(orgId);
    if (orgId === "__custom__") {
      setBrandKit({ ...DEFAULT_BRAND_KIT });
      setBlind({ ...DEFAULT_BLIND_MODE, enabled: true });
      return;
    }
    const found = orgs.find((o) => o.id === orgId);
    if (!found) return;
    setBrandKit(found.brandKit);
    setBlind({ ...found.blindDefaults, enabled: true });
  };

  return { orgs, selectedOrgId, selectOrg, blind, setBlind, brandKit, setBrandKit };
}

async function downloadBlindedPdfBlob(
  resume: ReturnType<typeof useResumeStore.getState>["resume"],
  brandKit: OrgBrandKit,
  blind: BlindModeOptions,
  previewName: string,
  translations: {
    present: string;
    phone: string;
    email: string;
    image: string;
    location: string;
    website: string;
  },
): Promise<void> {
  const prepared = applyOrgPresentation(resume, brandKit, blind);
  const doc = (
    <UniversalPdf
      resume={prepared.resume}
      templateName={prepared.resume.metadata.template || "carbon"}
      templateConfig={prepared.templateConfig}
      translations={translations}
    />
  );
  const blob = await pdf(doc).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const base = sanitizePdfFilename(previewName, resume.title).replace(/\.pdf$/i, "");
  link.download = `${base}-blind.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function BlindExportDialogBody({
  state,
  previewName,
}: {
  state: ReturnType<typeof useBlindBrandExportState>;
  previewName: string;
}): React.JSX.Element {
  const t = useTranslations("editor.blindBrand");

  return (
    <div className="space-y-4">
      {state.orgs.length > 0 ? (
        <Field>
          <FieldLabel>{t("orgPresetLabel")}</FieldLabel>
          <Select value={state.selectedOrgId} onValueChange={(v) => { if (v) state.selectOrg(v); }} modal={false}>
            <SelectTrigger aria-label={t("orgPresetLabel")}>
              <SelectValue>
                {state.selectedOrgId === "__custom__"
                  ? t("customPreset")
                  : (state.orgs.find((o) => o.id === state.selectedOrgId)?.name ?? t("customPreset"))}
              </SelectValue>
            </SelectTrigger>
            <SelectPopup>
              <SelectItem value="__custom__">{t("customPreset")}</SelectItem>
              {state.orgs.map((org) => (
                <SelectItem key={org.id} value={org.id}>{org.name}</SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </Field>
      ) : null}

      <BlindOptionToggles
        blind={state.blind}
        onPatchBlind={(patch) => { state.setBlind((prev) => ({ ...prev, ...patch })); }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>{t("aliasLabel")}</FieldLabel>
          <Input
            value={state.blind.candidateAlias}
            onChange={(e) => { state.setBlind((prev) => ({ ...prev, candidateAlias: e.target.value })); }}
            placeholder={t("aliasPlaceholder")}
            maxLength={60}
          />
        </Field>
        <Field>
          <FieldLabel>{t("headerNoteLabel")}</FieldLabel>
          <Input
            value={state.brandKit.headerNote}
            onChange={(e) => { state.setBrandKit((prev) => ({ ...prev, headerNote: e.target.value })); }}
            placeholder={t("headerNotePlaceholder")}
            maxLength={140}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1">
        <p className="font-semibold text-foreground">{t("previewHeading")}</p>
        <p className="text-muted-foreground">{t("previewLine", { name: previewName })}</p>
      </div>
    </div>
  );
}

export function BlindBrandExportButton(): React.JSX.Element {
  const t = useTranslations("editor.blindBrand");
  const tResume = useTranslations("resume");
  const resume = useResumeStore((s) => s.resume);
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const state = useBlindBrandExportState(open);

  const previewName = useMemo(
    () => formatBlindCandidateName(resume.personal.fullName, state.blind),
    [resume.personal.fullName, state.blind],
  );

  const handleExport = async (): Promise<void> => {
    setExporting(true);
    try {
      await downloadBlindedPdfBlob(resume, state.brandKit, state.blind, previewName, {
        present: tResume("present"),
        phone: tResume("phone"),
        email: tResume("email"),
        image: tResume("image"),
        location: tResume("location"),
        website: tResume("website"),
      });
      toastManager.add({ type: "success", title: t("exportedToast") });
      setOpen(false);
    } catch {
      toastManager.add({ type: "error", title: t("exportError") });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => { setOpen(true); }}
        className="civy-press text-muted-foreground hover:text-foreground hover:bg-card"
      >
        <EyeOff className="size-4" />
        <span>{t("trigger")}</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPopup className="max-w-lg max-h-[85dvh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <EyeOff className="size-4 text-primary" />
              <span>{t("title")}</span>
            </DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <BlindExportDialogBody state={state} previewName={previewName} />
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button type="button" variant="outline" />} disabled={exporting}>
              {t("cancel")}
            </DialogClose>
            <Button type="button" onClick={() => { void handleExport(); }} disabled={exporting}>
              {exporting ? <LoaderIcon className="size-4 animate-spin" /> : <DownloadIcon className="size-4" />}
              <span>{exporting ? t("exporting") : t("exportButton")}</span>
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </>
  );
}
