"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, Trash2, Check, Save, TriangleAlert } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useResumeStore } from "@/stores/useResumeStore";
import {
  getCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
  type CustomTemplate,
} from "@/lib/templates/actions";
import { getContrastRatio } from "@/lib/color-utils";
import type { Resume } from "@/types/resume";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogPanel,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

const COLOR_INPUT_CLASS =
  "h-9 w-full cursor-pointer rounded-md border border-input shadow-sm transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring [&::-moz-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-none";

function ColorSettingsField({
  colors,
  onUpdateColors,
}: {
  colors: Resume["metadata"]["colors"];
  onUpdateColors: (nextColors: Resume["metadata"]["colors"]) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const contrastRatio = getContrastRatio(colors.background, colors.text);

  return (
    <Field>
      <FieldLabel>Colors</FieldLabel>
      <div className="grid grid-cols-3 gap-4 w-full">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bg-color" className="text-xs text-muted-foreground font-medium cursor-pointer">
            Background
          </label>
          <input
            id="bg-color"
            type="color"
            value={colors.background}
            onChange={(e) => { onUpdateColors({ ...colors, background: e.target.value }); }}
            className={COLOR_INPUT_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="text-color" className="text-xs text-muted-foreground font-medium cursor-pointer">
            Text
          </label>
          <input
            id="text-color"
            type="color"
            value={colors.text}
            onChange={(e) => { onUpdateColors({ ...colors, text: e.target.value }); }}
            className={COLOR_INPUT_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="accent-color" className="text-xs text-muted-foreground font-medium cursor-pointer">
            Accent
          </label>
          <input
            id="accent-color"
            type="color"
            value={colors.accents[0] ?? "#2563eb"}
            onChange={(e) => {
              const nextAccents = [...colors.accents];
              nextAccents[0] = e.target.value;
              onUpdateColors({ ...colors, accents: nextAccents });
            }}
            className={COLOR_INPUT_CLASS}
          />
        </div>
      </div>

      {contrastRatio < 4.5 ? (
        <div className="flex items-center gap-2 mt-2 text-amber-500 bg-amber-50 dark:bg-amber-950/30 p-2 rounded border border-amber-200 dark:border-amber-900/50">
          <TriangleAlert className="size-4 shrink-0" />
          <p className="text-xs font-medium">{t("lowContrast", { ratio: contrastRatio.toFixed(1) })}</p>
        </div>
      ) : null}
    </Field>
  );
}

function SavedTemplatesList({
  isFetching,
  templates,
  isPending,
  onApply,
  onDelete,
}: {
  isFetching: boolean;
  templates: CustomTemplate[];
  isPending: boolean;
  onApply: (metadata: Resume["metadata"]) => void;
  onDelete: (id: string) => void;
}): React.JSX.Element | null {
  const t = useTranslations("editor.sidebar");

  if (isFetching) {
    return (
      <div className="mt-4 flex justify-center py-4 text-muted-foreground">
        <ThinkingOrb state="solving" size={20} aria-label="Loading templates" />
      </div>
    );
  }
  if (templates.length === 0) return null;

  return (
    <div className="mt-4 flex flex-col gap-2">
      {templates.map((tmpl) => (
        <div key={tmpl.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              <div className="size-4 rounded-full border border-border" style={{ backgroundColor: tmpl.metadata.colors.background }} />
              <div className="size-4 rounded-full border border-border" style={{ backgroundColor: tmpl.metadata.colors.accents[0] }} />
            </div>
            <span className="font-medium truncate max-w-[150px]">{tmpl.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => { onApply(tmpl.metadata); }} title={t("apply")} disabled={isPending}>
              <Check className="size-4 text-green-600" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { onDelete(tmpl.id); }} title={t("deleteTemplate")} disabled={isPending}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function mapSaveError(code: string, t: ReturnType<typeof useTranslations>): string {
  if (code === "LIMIT_FREE") return t("limitFree");
  if (code === "LIMIT_PRO") return t("limitPro");
  return t("saveError");
}

function PageOptionsField({
  showTopNote,
  showFooter,
  onToggleTopNote,
  onToggleFooter,
}: {
  showTopNote: boolean;
  showFooter: boolean;
  onToggleTopNote: (checked: boolean) => void;
  onToggleFooter: (checked: boolean) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  return (
    <Field>
      <FieldLabel>{t("pageOptions")}</FieldLabel>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label htmlFor="show-topnote" className="text-sm cursor-pointer">{t("showTopNote")}</label>
          <Switch id="show-topnote" checked={showTopNote} onCheckedChange={onToggleTopNote} />
        </div>
        <div className="flex items-center justify-between">
          <label htmlFor="show-footer" className="text-sm cursor-pointer">{t("showFooter")}</label>
          <Switch id="show-footer" checked={showFooter} onCheckedChange={onToggleFooter} />
        </div>
      </div>
    </Field>
  );
}

function SavedTemplatesSection({
  newTemplateName,
  errorMsg,
  isPending,
  isFetching,
  templates,
  onNameChange,
  onSave,
  onApply,
  onDelete,
}: {
  newTemplateName: string;
  errorMsg: string | null;
  isPending: boolean;
  isFetching: boolean;
  templates: CustomTemplate[];
  onNameChange: (value: string) => void;
  onSave: () => void;
  onApply: (metadata: Resume["metadata"]) => void;
  onDelete: (id: string) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  return (
    <Field>
      <FieldLabel>{t("savedTemplates")}</FieldLabel>
      <div className="flex gap-2">
        <Input
          value={newTemplateName}
          onChange={(e) => { onNameChange(e.target.value); }}
          placeholder={t("templateName")}
          className="flex-1"
          disabled={isPending}
        />
        <Button onClick={onSave} disabled={!newTemplateName.trim() || isPending} variant="secondary">
          {isPending ? <ThinkingOrb state="solving" size={20} aria-label="Saving" /> : <Save className="size-4" />}
          {t("save")}
        </Button>
      </div>
      {errorMsg ? <p className="mt-2 text-sm font-medium text-destructive">{errorMsg}</p> : null}
      <SavedTemplatesList
        isFetching={isFetching}
        templates={templates}
        isPending={isPending}
        onApply={onApply}
        onDelete={onDelete}
      />
    </Field>
  );
}

export function ResumeSettingsDialog({
  iconOnly = false,
}: {
  isCollapsed?: boolean;
  iconOnly?: boolean;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const [open, setOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [templates, setTemplates] = useState<CustomTemplate[]>([]);
  const [isPending, startTransition] = useTransition();
  const [isFetching, setIsFetching] = useState(false);
  const metadata = useResumeStore((state) => state.resume.metadata);
  const updateMetadata = useResumeStore((state) => state.updateMetadata);

  const handleOpenChange = (nextOpen: boolean): void => {
    setOpen(nextOpen);
    if (!nextOpen) return;
    setIsFetching(true);
    void getCustomTemplates()
      .then((data) => { setTemplates(data); })
      .catch(() => { toastManager.add({ type: "error", title: t("saveError") }); })
      .finally(() => { setIsFetching(false); });
  };

  const handleSaveTemplate = (): void => {
    if (!newTemplateName.trim() || isPending) return;
    setErrorMsg(null);
    startTransition(async () => {
      try {
        const res = await saveCustomTemplate(newTemplateName.trim(), metadata);
        if (res.error) { setErrorMsg(mapSaveError(res.error, t)); return; }
        const saved = res.data;
        if (saved) { setTemplates((prev) => [saved, ...prev]); setNewTemplateName(""); }
      } catch { setErrorMsg(t("saveError")); }
    });
  };

  const handleDeleteTemplate = (id: string): void => {
    if (isPending) return;
    startTransition(async () => {
      try {
        await deleteCustomTemplate(id);
        setTemplates((prev) => prev.filter((item) => item.id !== id));
      } catch { toastManager.add({ type: "error", title: t("saveError") }); }
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Button
        variant="ghost"
        size={iconOnly ? "icon-sm" : "sm"}
        onClick={() => { handleOpenChange(true); }}
        aria-label={t("settings")}
        className="text-muted-foreground hover:text-foreground"
      >
        <SlidersHorizontal className="size-4" />
        {!iconOnly ? <span>{t("settings")}</span> : null}
      </Button>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t("settings")}</DialogTitle>
          <DialogDescription>{t("appearanceDesc")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-col gap-6">
            <ColorSettingsField colors={metadata.colors} onUpdateColors={(colors) => { updateMetadata({ colors }); }} />
            <PageOptionsField
              showTopNote={metadata.showTopNote}
              showFooter={metadata.showFooter}
              onToggleTopNote={(checked) => { updateMetadata({ showTopNote: checked }); }}
              onToggleFooter={(checked) => { updateMetadata({ showFooter: checked }); }}
            />
            <SavedTemplatesSection
              newTemplateName={newTemplateName}
              errorMsg={errorMsg}
              isPending={isPending}
              isFetching={isFetching}
              templates={templates}
              onNameChange={(value) => { setNewTemplateName(value); if (errorMsg) setErrorMsg(null); }}
              onSave={handleSaveTemplate}
              onApply={updateMetadata}
              onDelete={handleDeleteTemplate}
            />
          </div>
        </DialogPanel>
      </DialogContent>
    </Dialog>
  );
}
