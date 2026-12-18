"use client";

import type * as React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, CompassIcon, ExternalLinkIcon, SparklesIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import {
  getShareDiscoveryState,
  updateShareDiscoveryAction,
  type ShareDiscoveryClientState,
} from "@/lib/resumes/discovery-actions";
import {
  AVAILABILITY_OPTIONS,
  WORK_MODES,
  type AvailabilityStatus,
  type WorkMode,
} from "@/lib/resumes/discovery-schema";

function DiscoveryEndpointLinks({ shareUrl }: { shareUrl: string }): React.JSX.Element {
  const t = useTranslations("share.discovery");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const llmsUrl = `${shareUrl}/llms.txt`;
  const jsonLdUrl = `${shareUrl}/profile.json`;

  const copyTarget = (key: string, url: string): void => {
    void navigator.clipboard.writeText(url).then(() => {
      setCopiedKey(key);
      setTimeout(() => { setCopiedKey(null); }, 1800);
    });
  };

  return (
    <div className="space-y-2 rounded-md border border-primary/25 bg-primary/5 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">{t("endpointsHeading")}</span>
        <Link href="/talent" className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
          <span>{t("directoryLink")}</span>
          <ExternalLinkIcon className="size-3" />
        </Link>
      </div>
      {[
        { key: "llms", label: t("llmsLink"), url: llmsUrl },
        { key: "json", label: t("jsonLdLink"), url: jsonLdUrl },
      ].map((item) => (
        <div key={item.key} className="flex items-center justify-between gap-2 rounded bg-card px-2 py-1 border border-border">
          <span className="truncate font-mono text-[10px] text-muted-foreground">
            {item.label}: {item.url}
          </span>
          <Button type="button" size="xs" variant="ghost" onClick={() => { copyTarget(item.key, item.url); }}>
            {copiedKey === item.key ? <CheckIcon className="size-3 text-primary" /> : <CopyIcon className="size-3" />}
          </Button>
        </div>
      ))}
    </div>
  );
}

function DiscoveryVaultFields({
  state,
  tagsDraft,
  saving,
  onTagsDraftChange,
  onPatch,
  onSave,
}: {
  state: ShareDiscoveryClientState;
  tagsDraft: string;
  saving: boolean;
  onTagsDraftChange: (val: string) => void;
  onPatch: (patch: Partial<ShareDiscoveryClientState>) => void;
  onSave: () => void;
}): React.JSX.Element {
  const t = useTranslations("share.discovery");

  return (
    <>
      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">{t("roleTagsLabel")}</label>
        <Input
          value={tagsDraft}
          onChange={(e) => { onTagsDraftChange(e.target.value); }}
          placeholder={t("roleTagsPlaceholder")}
          maxLength={240}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">{t("contextVaultLabel")}</label>
        <textarea
          rows={3}
          value={state.contextVault}
          onChange={(e) => { onPatch({ contextVault: e.target.value }); }}
          placeholder={t("contextVaultPlaceholder")}
          maxLength={4000}
          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/24"
        />
      </div>

      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-2">
        <span className="font-medium text-foreground">{t("allowAiQaLabel")}</span>
        <Switch checked={state.allowAiQa} disabled={saving} onCheckedChange={(v) => { onPatch({ allowAiQa: v }); }} />
      </div>

      <Button type="button" size="xs" onClick={onSave} disabled={saving}>
        <span>{saving ? t("saving") : t("saveButton")}</span>
      </Button>
    </>
  );
}

function DiscoveryIdentityFields({
  state,
  onPatch,
}: {
  state: ShareDiscoveryClientState;
  onPatch: (patch: Partial<ShareDiscoveryClientState>) => void;
}): React.JSX.Element {
  const t = useTranslations("share.discovery");

  const toggleWorkMode = (mode: WorkMode): void => {
    const exists = state.workModes.includes(mode);
    const next = exists ? state.workModes.filter((m) => m !== mode) : [...state.workModes, mode];
    onPatch({ workModes: next });
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">{t("headlineLabel")}</label>
          <Input
            value={state.headline}
            onChange={(e) => { onPatch({ headline: e.target.value }); }}
            placeholder={t("headlinePlaceholder")}
            maxLength={160}
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">{t("regionLabel")}</label>
          <Input
            value={state.locationRegion}
            onChange={(e) => { onPatch({ locationRegion: e.target.value }); }}
            placeholder={t("regionPlaceholder")}
            maxLength={80}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">{t("availabilityLabel")}</label>
          <Select
            value={state.availability}
            onValueChange={(val: AvailabilityStatus | null) => { if (val) onPatch({ availability: val }); }}
            modal={false}
          >
            <SelectTrigger aria-label={t("availabilityLabel")}>
              <SelectValue>{t(`availability.${state.availability}`)}</SelectValue>
            </SelectTrigger>
            <SelectPopup>
              {AVAILABILITY_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>{t(`availability.${opt}`)}</SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">{t("workModesLabel")}</label>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {WORK_MODES.map((mode) => {
              const active = state.workModes.includes(mode);
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => { toggleWorkMode(mode); }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    active ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {t(`workModes.${mode}`)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function DiscoveryFormFields({
  state,
  tagsDraft,
  saving,
  onTagsDraftChange,
  onPatch,
  onToggleDiscoverable,
  onSave,
}: {
  state: ShareDiscoveryClientState;
  tagsDraft: string;
  saving: boolean;
  onTagsDraftChange: (val: string) => void;
  onPatch: (patch: Partial<ShareDiscoveryClientState>) => void;
  onToggleDiscoverable: (checked: boolean) => void;
  onSave: () => void;
}): React.JSX.Element {
  const t = useTranslations("share.discovery");

  return (
    <div className="space-y-3 pt-1 text-xs">
      <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-2.5 py-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-foreground">{t("discoverableLabel")}</span>
            {!state.canEnableDiscovery ? (
              <Badge variant="outline" size="sm">
                <SparklesIcon className="size-2.5 text-primary" />
                <span>{t("proBadge")}</span>
              </Badge>
            ) : null}
          </div>
          <p className="text-[11px] text-muted-foreground">{t("discoverableDesc")}</p>
        </div>
        <Switch checked={state.discoverable} disabled={saving} onCheckedChange={onToggleDiscoverable} />
      </div>

      <DiscoveryIdentityFields state={state} onPatch={onPatch} />

      <DiscoveryVaultFields
        state={state}
        tagsDraft={tagsDraft}
        saving={saving}
        onTagsDraftChange={onTagsDraftChange}
        onPatch={onPatch}
        onSave={onSave}
      />
    </div>
  );
}

function useShareDiscoveryController(resumeId: string) {
  const t = useTranslations("share.discovery");
  const [expanded, setExpanded] = useState(false);
  const [state, setState] = useState<ShareDiscoveryClientState | null>(null);
  const [tagsDraft, setTagsDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    if (!expanded || state !== null) return;
    void getShareDiscoveryState(resumeId).then((res) => {
      if (res.ok) {
        setState(res.state);
        setTagsDraft(res.state.roleTags.join(", "));
      }
    });
  }, [expanded, resumeId, state]);

  const handleSave = async (overrideDiscoverable?: boolean): Promise<void> => {
    if (!state) return;
    const roleTags = tagsDraft.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10);
    setSaving(true);
    try {
      const res = await updateShareDiscoveryAction(resumeId, {
        discoverable: overrideDiscoverable ?? state.discoverable,
        headline: state.headline,
        locationRegion: state.locationRegion,
        availability: state.availability,
        workModes: state.workModes,
        roleTags,
        contextVault: state.contextVault,
        allowAiQa: state.allowAiQa,
      });
      if (!res.ok) {
        if (res.error === "proRequired") { setUpgradeOpen(true); return; }
        toastManager.add({ type: "error", title: t("saveError") });
        return;
      }
      setState(res.state);
      setTagsDraft(res.state.roleTags.join(", "));
      toastManager.add({ type: "success", title: t("savedToast") });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDiscoverable = (checked: boolean): void => {
    if (!state) return;
    if (checked && !state.canEnableDiscovery) { setUpgradeOpen(true); return; }
    setState({ ...state, discoverable: checked });
    void handleSave(checked);
  };

  return {
    expanded, setExpanded, state, setState, tagsDraft, setTagsDraft,
    saving, upgradeOpen, setUpgradeOpen, handleSave, handleToggleDiscoverable,
  };
}

export function ShareDiscoveryPanel({
  resumeId,
  shareUrl,
}: {
  resumeId: string;
  shareUrl: string;
}): React.JSX.Element {
  const t = useTranslations("share.discovery");
  const ctrl = useShareDiscoveryController(resumeId);

  return (
    <>
      <div className="rounded-lg border border-border bg-muted/25 p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
            <CompassIcon className="size-3.5 text-primary" />
            {t("heading")}
          </span>
          <Button type="button" size="xs" variant="outline" onClick={() => { ctrl.setExpanded((v) => !v); }}>
            {ctrl.expanded ? t("hide") : t("configure")}
          </Button>
        </div>

        {ctrl.expanded && ctrl.state ? (
          <>
            <DiscoveryFormFields
              state={ctrl.state}
              tagsDraft={ctrl.tagsDraft}
              saving={ctrl.saving}
              onTagsDraftChange={ctrl.setTagsDraft}
              onPatch={(patch) => { ctrl.setState((prev) => (prev ? { ...prev, ...patch } : prev)); }}
              onToggleDiscoverable={ctrl.handleToggleDiscoverable}
              onSave={() => { void ctrl.handleSave(); }}
            />
            {ctrl.state.discoverable && shareUrl ? <DiscoveryEndpointLinks shareUrl={shareUrl} /> : null}
          </>
        ) : null}
      </div>

      <UpgradeModal trigger={null} open={ctrl.upgradeOpen} onOpenChange={ctrl.setUpgradeOpen} />
    </>
  );
}
