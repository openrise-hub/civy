"use client";

import type * as React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Code2, CreditCard, Shield, SlidersHorizontal, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmailChangeCard, PasswordCard, ProfileCard } from "./AccountCards";
import { PreferencesCard } from "./PreferencesCard";
import { DangerZoneCard, DataExportCard, SubscriptionCard } from "./BillingAndDangerCards";
import { DeveloperApiCard } from "./DeveloperApiCard";

type SettingsTab = "profile" | "security" | "preferences" | "developer" | "billing";

interface TabDef {
  id: SettingsTab;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SETTINGS_TABS: TabDef[] = [
  { id: "profile", labelKey: "profile", fallback: "Profile", icon: User },
  { id: "security", labelKey: "security", fallback: "Security", icon: Shield },
  { id: "preferences", labelKey: "preferences", fallback: "Preferences", icon: SlidersHorizontal },
  { id: "developer", labelKey: "developerApi", fallback: "Developer API", icon: Code2 },
  { id: "billing", labelKey: "subscription", fallback: "Billing & Data", icon: CreditCard },
];

function SettingsTabPanel({ activeTab }: { activeTab: SettingsTab }): React.JSX.Element {
  switch (activeTab) {
    case "profile":
      return (
        <div className="space-y-5">
          <ProfileCard />
          <EmailChangeCard />
        </div>
      );
    case "security":
      return (
        <div className="space-y-5">
          <PasswordCard />
        </div>
      );
    case "preferences":
      return (
        <div className="space-y-5">
          <PreferencesCard />
        </div>
      );
    case "developer":
      return (
        <div className="space-y-5">
          <DeveloperApiCard />
        </div>
      );
    case "billing":
      return (
        <div className="space-y-5">
          <SubscriptionCard />
          <DataExportCard />
          <DangerZoneCard />
        </div>
      );
  }
}

export default function SettingsPage(): React.JSX.Element {
  const t = useTranslations("settings");
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-border">
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("title")}</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav
          className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible"
          aria-label={t("title")}
        >
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const label = t.has(tab.labelKey) ? t(tab.labelKey) : tab.fallback;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setActiveTab(tab.id); }}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors text-left",
                  isActive
                    ? "bg-card border border-border text-foreground font-medium shadow-2xs"
                    : "border border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className={cn("size-4 shrink-0", isActive ? "text-primary" : "opacity-75")} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="max-w-2xl">
          <SettingsTabPanel activeTab={activeTab} />
        </div>
      </div>
    </div>
  );
}
