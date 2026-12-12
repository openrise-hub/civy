"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from "@/lib/locales";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { useUser } from "@/contexts/UserContext";
import { useTheme } from "@/components/ThemeProvider";
import { updatePreferences } from "@/lib/profile/actions";

type ThemeOption = "light" | "dark" | "system";

const THEME_OPTIONS: { value: ThemeOption; labelKey: string }[] = [
  { value: "light", labelKey: "light" },
  { value: "dark", labelKey: "dark" },
  { value: "system", labelKey: "systemTheme" },
];

function setPreferenceCookie(name: "NEXT_LOCALE" | "NEXT_THEME", value: string): void {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function PreferencesCard(): React.JSX.Element {
  const { profile } = useUser();
  const { theme, setThemeState } = useTheme();
  const t = useTranslations("settings");

  const handleSelectLocale = async (locale: Locale): Promise<void> => {
    setPreferenceCookie("NEXT_LOCALE", locale);
    await updatePreferences({ locale });
    window.location.reload();
  };

  const handleSelectTheme = async (nextTheme: ThemeOption): Promise<void> => {
    setThemeState(nextTheme);
    setPreferenceCookie("NEXT_THEME", nextTheme);
    await updatePreferences({ theme: nextTheme });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("preferences")}</CardTitle>
        <CardDescription>{t("preferencesDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Field className="space-y-2.5">
          <FieldLabel>{t("language")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_LOCALES.map((locale) => {
              const isSelected = profile?.locale === locale;
              return (
                <Button
                  key={locale}
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  onClick={() => { void handleSelectLocale(locale); }}
                >
                  {LOCALE_LABELS[locale]}
                  {isSelected ? <Check className="size-3.5" /> : null}
                </Button>
              );
            })}
          </div>
        </Field>

        <Field className="space-y-2.5">
          <FieldLabel>{t("theme")}</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {THEME_OPTIONS.map((option) => {
              const isSelected = theme === option.value;
              return (
                <Button
                  key={option.value}
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  onClick={() => { void handleSelectTheme(option.value); }}
                >
                  {t(option.labelKey)}
                  {isSelected ? <Check className="size-3.5" /> : null}
                </Button>
              );
            })}
          </div>
        </Field>
      </CardContent>
    </Card>
  );
}
