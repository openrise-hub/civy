"use client";

import type React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmailChangeCard, PasswordCard, ProfileCard } from "./AccountCards";
import { PreferencesCard } from "./PreferencesCard";
import { DangerZoneCard, DataExportCard, SubscriptionCard } from "./BillingAndDangerCards";

export default function SettingsPage(): React.JSX.Element {
  const t = useTranslations("settings");

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-3">
          <Button variant="ghost" size="icon" render={<Link href="/dashboard" />}>
            <ArrowLeft className="size-5" />
          </Button>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
        </div>

        <div className="space-y-6">
          <ProfileCard />
          <EmailChangeCard />
          <PreferencesCard />
          <PasswordCard />
          <SubscriptionCard />
          <DataExportCard />
          <DangerZoneCard />
        </div>
      </div>
    </div>
  );
}
