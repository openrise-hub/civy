"use client";

import type * as React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { redeemOrgSeatCodeAction } from "@/lib/organizations/org-actions";

export function RedeemSeatCodeCard(): React.JSX.Element {
  const t = useTranslations("premium.redeemCode");
  const tErrors = useTranslations("organizations.redeem.errors");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (code.trim().length < 6) return;
    startTransition(async () => {
      const res = await redeemOrgSeatCodeAction(code);
      if (!res.ok) {
        toastManager.add({ type: "error", title: tErrors(res.error) || tErrors("invalid_code") });
        return;
      }
      setCode("");
      toastManager.add({
        type: "success",
        title: t("successToast", { org: res.result.orgName, days: res.result.proDaysGranted }),
      });
      router.refresh();
    });
  };

  return (
    <Card className="max-w-3xl">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          <CardTitle className="text-base">{t("title")}</CardTitle>
        </div>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={code}
            onChange={(e) => { setCode(e.target.value); }}
            placeholder="CIVY-XXXX-XXXX"
            maxLength={40}
            className="font-mono text-sm"
          />
          <Button type="submit" disabled={pending || code.trim().length < 6}>
            {pending ? t("redeeming") : t("button")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
