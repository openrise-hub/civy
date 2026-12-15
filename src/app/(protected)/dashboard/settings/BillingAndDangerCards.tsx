"use client";

import type React from "react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, CreditCard, Download } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { toastManager } from "@/components/ui/toast";
import { UpgradeModal } from "@/components/upgrade/UpgradeModal";
import { useUser } from "@/contexts/UserContext";
import { isCommunityEdition } from "@/lib/edition";
import { deleteAccount } from "@/lib/auth/actions";
import { cancelSubscription } from "@/lib/profile/actions";

function formatRenewalDate(dateString: string | null, locale: string): string {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function SubscriptionCard(): React.JSX.Element | null {
  const { profile, isPremium } = useUser();
  const locale = useLocale();
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  if (isCommunityEdition()) return null;

  const handleCancel = (): void => {
    startTransition(async () => {
      const result = await cancelSubscription();
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
        return;
      }
      toastManager.add({ type: "success", title: t("subscriptionCanceled") });
      setShowCancelConfirm(false);
      router.refresh();
    });
  };

  const renderFooter = (): React.JSX.Element => {
    if (!isPremium) {
      return <UpgradeModal trigger={<Button>{t("upgradeToPro")}</Button>} />;
    }
    if (showCancelConfirm) {
      return (
        <div className="flex w-full items-center gap-2">
          <span className="text-sm text-destructive">{t("cancelConfirm")}</span>
          <Button size="sm" variant="destructive" onClick={handleCancel} disabled={pending}>
            {pending ? t("canceling") : t("confirmCancel")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowCancelConfirm(false)}
            disabled={pending}
          >
            {tCommon("cancel")}
          </Button>
        </div>
      );
    }
    return (
      <Button variant="outline" onClick={() => setShowCancelConfirm(true)}>
        {t("cancelSubscription")}
      </Button>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CreditCard className="size-5 text-muted-foreground" />
          <CardTitle>{t("subscription")}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{t("currentPlan")}</span>
          <span className="font-medium">
            {isPremium ? t("proTierLabel", { tier: profile?.premium_tier ?? "-" }) : t("freePlan")}
          </span>
        </div>
        {isPremium ? (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t("renewsOn")}</span>
            <span className="text-sm">{formatRenewalDate(profile?.premium_until ?? null, locale)}</span>
          </div>
        ) : null}
      </CardContent>
      <CardFooter>{renderFooter()}</CardFooter>
    </Card>
  );
}

export function DataExportCard(): React.JSX.Element {
  const t = useTranslations("settings");
  const [pending, setPending] = useState(false);

  const handleExport = async (): Promise<void> => {
    setPending(true);
    try {
      const res = await fetch("/api/export");
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("exportFailed"));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `civy-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      toastManager.add({ type: "success", title: t("exportSuccess") });
    } catch (err) {
      toastManager.add({
        type: "error",
        title: err instanceof Error ? err.message : t("exportFailed"),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Download className="size-5 text-muted-foreground" />
          <CardTitle>{t("exportData")}</CardTitle>
        </div>
        <CardDescription>{t("exportDataDescription")}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button variant="outline" onClick={() => void handleExport()} disabled={pending}>
          {pending ? t("exporting") : t("downloadData")}
        </Button>
      </CardFooter>
    </Card>
  );
}

export function DangerZoneCard(): React.JSX.Element {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const [confirmText, setConfirmText] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleDelete = (): void => {
    if (confirmText !== "DELETE") return;
    startTransition(async () => {
      const result = await deleteAccount();
      if (result.error) {
        toastManager.add({ type: "error", title: result.error });
      }
    });
  };

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-destructive" />
          <CardTitle className="text-destructive">{t("dangerZone")}</CardTitle>
        </div>
        <CardDescription>{t("deleteAccountWarning")}</CardDescription>
      </CardHeader>
      <CardContent>
        {showConfirm ? (
          <div className="space-y-4">
            <p className="text-sm text-destructive font-medium">
              {t("deleteAccountConfirmMessage")}
            </p>
            <Field>
              <FieldLabel>{t("typeDeleteToConfirm")}</FieldLabel>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="max-w-48"
              />
            </Field>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={pending || confirmText !== "DELETE"}
              >
                {pending ? t("deleting") : t("permanentlyDelete")}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowConfirm(false);
                  setConfirmText("");
                }}
                disabled={pending}
              >
                {tCommon("cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="destructive" onClick={() => setShowConfirm(true)}>
            {t("deleteAccount")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
