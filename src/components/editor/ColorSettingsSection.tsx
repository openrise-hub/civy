"use client";

import type * as React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { MIN_WCAG_AA, resolveTemplateSurfaces, type TemplateSurfaces } from "@/lib/color-contrast-engine";
import {
  applyAccessibleColorOverrides,
  type ColorRole,
  resetColorOverrides,
  syncMetadataColors,
} from "@/lib/template-color-overrides";
import type { Resume } from "@/types/resume";
import type { TemplateConfig } from "@/types/template";
import type { ContrastPickerMode } from "./contrast-picker-canvas";
import { ContrastColorPicker } from "./ContrastColorPicker";

interface RoleSpec {
  id: ColorRole;
  label: string;
  value: string;
  surfaces: readonly string[];
  surfaceLabel: string;
  mode: ContrastPickerMode;
}

function buildRoleSpecs(
  resolved: TemplateConfig,
  surfaces: TemplateSurfaces,
  t: (key: string) => string,
): RoleSpec[] {
  const roles: RoleSpec[] = [
    {
      id: "accent",
      label: t("colorRoleAccent"),
      value: resolved.colors.sectionTitles,
      surfaces: [surfaces.pageBg],
      surfaceLabel: surfaces.sidebarBg ? t("surfacePageAuto") : t("surfacePage"),
      mode: "foreground",
    },
    {
      id: "text",
      label: t("colorRoleText"),
      value: resolved.colors.body,
      surfaces: [surfaces.pageBg, surfaces.badgeSurfaceOnPage],
      surfaceLabel: t("surfacePageAndBadge"),
      mode: "foreground",
    },
    {
      id: "page",
      label: t("colorRolePage"),
      value: surfaces.pageBg,
      surfaces: [resolved.colors.body],
      surfaceLabel: t("surfaceTextAndBadge"),
      mode: "surface",
    },
  ];

  if (surfaces.sidebarBg) {
    roles.push({
      id: "sidebar",
      label: t("colorRoleSidebar"),
      value: surfaces.sidebarBg,
      surfaces: [resolved.layout?.sidebarTextColor ?? resolved.colors.body],
      surfaceLabel: t("surfaceSidebarText"),
      mode: "surface",
    });
  }
  return roles;
}

function ColorRoleTabBar({
  roleSpecs,
  currentRole,
  ariaLabel,
  onSelectRole,
}: {
  roleSpecs: RoleSpec[];
  currentRole: ColorRole;
  ariaLabel: string;
  onSelectRole: (role: ColorRole) => void;
}): React.JSX.Element {
  return (
    <div className="grid w-full grid-cols-3 gap-1.5 sm:grid-cols-4" role="tablist" aria-label={ariaLabel}>
      {roleSpecs.map((role) => {
        const active = role.id === currentRole;
        return (
          <button
            key={role.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              onSelectRole(role.id);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "border-foreground bg-accent text-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: role.value }}
            />
            <span>{role.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ColorSettingsSection({
  baseConfig,
  templateConfig,
  resolvedConfig,
  colors,
  onChange,
}: {
  baseConfig: TemplateConfig;
  templateConfig: Partial<TemplateConfig> | undefined;
  resolvedConfig: TemplateConfig;
  colors: Resume["metadata"]["colors"];
  onChange: (
    nextTemplateConfig: Partial<TemplateConfig> | undefined,
    nextColors: Resume["metadata"]["colors"],
  ) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const roleSpecs = useMemo(() => {
    const surfaces = resolveTemplateSurfaces(resolvedConfig);
    return buildRoleSpecs(resolvedConfig, surfaces, t);
  }, [resolvedConfig, t]);
  const [selectedRole, setSelectedRole] = useState<ColorRole>("accent");
  const activeSpec = roleSpecs.find((r) => r.id === selectedRole) ?? roleSpecs[0];
  const currentRole = activeSpec?.id ?? "accent";

  const handlePickColor = (hex: string): void => {
    const nextConfig = applyAccessibleColorOverrides(baseConfig, templateConfig, {
      role: currentRole,
      hex,
    });
    const nextResolved: TemplateConfig = {
      ...resolvedConfig,
      colors: { ...resolvedConfig.colors, ...(nextConfig.colors ?? {}) },
      ...(resolvedConfig.layout || nextConfig.layout
        ? {
            layout: {
              ...(resolvedConfig.layout ?? { variant: "single-classic" as const }),
              ...(nextConfig.layout ?? {}),
            },
          }
        : {}),
    };
    onChange(nextConfig, syncMetadataColors(nextResolved, colors));
  };

  const handleReset = (): void => {
    const cleared = resetColorOverrides(baseConfig, templateConfig);
    onChange(cleared, syncMetadataColors(baseConfig, colors));
  };

  return (
    <Field>
      <div className="flex w-full items-center justify-between gap-2">
        <FieldLabel>{t("colorsHeading")}</FieldLabel>
        <Button type="button" variant="ghost" size="xs" onClick={handleReset} className="h-6 px-2 text-xs">
          <RotateCcw className="size-3" aria-hidden="true" />
          <span>{t("reset")}</span>
        </Button>
      </div>

      <ColorRoleTabBar roleSpecs={roleSpecs} currentRole={currentRole} ariaLabel={t("colorTargetAria")} onSelectRole={setSelectedRole} />

      {activeSpec ? (
        <div className="w-full rounded-lg border border-border/80 bg-card/50 p-3">
          <ContrastColorPicker
            key={activeSpec.id}
            value={activeSpec.value}
            surfaces={activeSpec.surfaces}
            surfaceLabel={activeSpec.surfaceLabel}
            mode={activeSpec.mode}
            minRatio={MIN_WCAG_AA}
            onChange={handlePickColor}
          />
        </div>
      ) : null}
    </Field>
  );
}
