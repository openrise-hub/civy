"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Sparkles } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { ALL_TEMPLATES, DEFAULT_TEMPLATE } from "@/constants/limits";
import { compileCvFromLedgerAction } from "@/lib/ledger/ledger-actions";

const COMPILE_ERROR_KEYS: Record<string, string> = {
  emptyLedger: "errorEmptyLedger",
  limitFree: "errorLimitFree",
  limitPro: "errorLimitPro",
  aiFailed: "errorAiFailed",
  aiQuotaExceeded: "errorAiQuotaExceeded",
  invalidInput: "errorInvalidInput",
};

function useCompileRoleForm() {
  const t = useTranslations("ledger.compile");
  const router = useRouter();
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [template, setTemplate] = useState<string>(DEFAULT_TEMPLATE);
  const [pending, startTransition] = useTransition();

  const handleCompile = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!targetRole.trim()) return;
    startTransition(async () => {
      const result = await compileCvFromLedgerAction({
        targetRole: targetRole.trim(),
        jobDescription: jobDescription.trim(),
        template,
      });
      if (!result.ok) {
        const msgKey = COMPILE_ERROR_KEYS[result.error] ?? "errorGeneric";
        toastManager.add({ type: "error", title: t(msgKey) });
        return;
      }
      toastManager.add({ type: "success", title: t("compiledToast") });
      router.push(`/editor/${result.id}`);
    });
  };

  return { targetRole, setTargetRole, jobDescription, setJobDescription, template, setTemplate, pending, handleCompile };
}

export function CompileRoleCard({ hasData }: { hasData: boolean }): React.JSX.Element {
  const t = useTranslations("ledger.compile");
  const tTpl = useTranslations("templates.names");
  const form = useCompileRoleForm();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <form onSubmit={form.handleCompile}>
        <CardContent className="space-y-3.5">
          <Field>
            <FieldLabel>{t("targetRoleLabel")}</FieldLabel>
            <Input
              value={form.targetRole}
              onChange={(e) => { form.setTargetRole(e.target.value); }}
              placeholder={t("targetRolePlaceholder")}
              maxLength={120}
              disabled={form.pending}
              required
            />
          </Field>

          <Field>
            <FieldLabel>{t("templateLabel")}</FieldLabel>
            <Select
              value={form.template}
              onValueChange={(next: string | null) => { if (next) form.setTemplate(next); }}
              modal={false}
            >
              <SelectTrigger aria-label={t("templateLabel")}>
                <SelectValue>{tTpl(form.template)}</SelectValue>
              </SelectTrigger>
              <SelectPopup>
                {ALL_TEMPLATES.map((tpl) => (
                  <SelectItem key={tpl} value={tpl}>
                    {tTpl(tpl)}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>
          </Field>

          <Field>
            <FieldLabel>{t("jobDescriptionLabel")}</FieldLabel>
            <textarea
              rows={4}
              value={form.jobDescription}
              onChange={(e) => { form.setJobDescription(e.target.value); }}
              placeholder={t("jobDescriptionPlaceholder")}
              maxLength={15_000}
              disabled={form.pending}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/24"
            />
          </Field>
        </CardContent>
        <CardFooter>
          <Button
            type="submit"
            disabled={form.pending || !hasData || form.targetRole.trim().length < 2}
            className="w-full justify-center"
          >
            {form.pending ? (
              <ThinkingOrb state="composing" size={20} aria-label={t("compilingAria")} />
            ) : (
              <ArrowRight className="size-4 rtl:rotate-180" />
            )}
            <span>{form.pending ? t("compiling") : t("compileButton")}</span>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
