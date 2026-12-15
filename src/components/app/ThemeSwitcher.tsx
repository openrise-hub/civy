"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";

function persistThemeCookie(theme: "light" | "dark"): void {
  document.cookie = `NEXT_THEME=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function useToggleTheme(): { isDark: boolean; toggleTheme: () => void } {
  const { theme, setThemeState } = useTheme();
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"));

  const toggleTheme = (): void => {
    const next: "light" | "dark" = isDark ? "light" : "dark";
    setThemeState(next);
    persistThemeCookie(next);
    void import("@/lib/profile/actions")
      .then((actions) => actions.updatePreferences({ theme: next }))
      .catch(() => undefined);
  };

  return { isDark, toggleTheme };
}

export function ThemeSwitcher(): React.JSX.Element {
  const t = useTranslations("common");
  const { toggleTheme } = useToggleTheme();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={toggleTheme}
      aria-label={t("toggleTheme")}
      title={t("toggleTheme")}
      className="text-muted-foreground hover:text-foreground"
    >
      <Sun className="size-4 hidden dark:block" />
      <Moon className="size-4 block dark:hidden" />
    </Button>
  );
}
