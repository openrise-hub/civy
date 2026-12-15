"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { useUser } from "@/contexts/UserContext";
import { LOCALE_LABELS, type Locale } from "@/lib/locales";
import { Languages } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { Button } from "@/components/ui/button";

const SUPPORTED_LOCALES = Object.keys(LOCALE_LABELS) as Locale[];

function persistLocaleCookie(locale: Locale): void {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageToggle(): React.JSX.Element {
  const t = useTranslations("common");
  const { profile } = useUser();

  const handleLanguageChange = async (locale: Locale): Promise<void> => {
    persistLocaleCookie(locale);
    const actions = await import("@/lib/profile/actions");
    await actions.updatePreferences({ locale });
    window.location.reload();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("selectLanguage")} />}>
        <Languages className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8}>
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            onClick={() => {
              void handleLanguageChange(locale);
            }}
          >
            {LOCALE_LABELS[locale]} {profile?.locale === locale ? "✓" : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
