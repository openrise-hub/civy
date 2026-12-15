"use client";

import type * as React from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  DENSITY_PRESETS,
  RESUME_FONT_OPTIONS,
  type DensityPreset,
} from "@/lib/templates/layout-presets";
import type { PageSize } from "@/types/template";

export function LayoutTypographyField({
  fontFamily,
  density,
  pageSize,
  onFontChange,
  onDensityChange,
  onPageSizeChange,
}: {
  fontFamily: string;
  density: DensityPreset;
  pageSize: PageSize;
  onFontChange: (font: string) => void;
  onDensityChange: (density: DensityPreset) => void;
  onPageSizeChange: (size: PageSize) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const densityLabelKey = (key: DensityPreset): "densityCompact" | "densityBalanced" | "densitySpacious" => {
    if (key === "compact") return "densityCompact";
    if (key === "spacious") return "densitySpacious";
    return "densityBalanced";
  };

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel>{t("fontFamily")}</FieldLabel>
        <div className="grid grid-cols-2 gap-1.5 w-full">
          {RESUME_FONT_OPTIONS.map((option) => (
            <Button
              key={option.value}
              size="xs"
              variant={fontFamily === option.value ? "default" : "outline"}
              onClick={() => { onFontChange(option.value); }}
              className="justify-center"
            >
              {option.value === "Times New Roman" ? t("fontTimesSerif") : option.label}
            </Button>
          ))}
        </div>
      </Field>

      <Field>
        <FieldLabel>{t("spacingDensity")}</FieldLabel>
        <div className="grid grid-cols-3 gap-1.5 w-full">
          {(Object.keys(DENSITY_PRESETS) as DensityPreset[]).map((key) => (
            <Button
              key={key}
              size="xs"
              variant={density === key ? "default" : "outline"}
              onClick={() => { onDensityChange(key); }}
              className="justify-center"
            >
              {t(densityLabelKey(key))}
            </Button>
          ))}
        </div>
      </Field>

      <Field>
        <FieldLabel>{t("paperSize")}</FieldLabel>
        <div className="grid grid-cols-2 gap-1.5 w-full">
          <Button
            size="xs"
            variant={pageSize === "a4" ? "default" : "outline"}
            onClick={() => { onPageSizeChange("a4"); }}
          >
            {t("paperA4")}
          </Button>
          <Button
            size="xs"
            variant={pageSize === "us-letter" ? "default" : "outline"}
            onClick={() => { onPageSizeChange("us-letter"); }}
          >
            {t("paperLetter")}
          </Button>
        </div>
      </Field>
    </div>
  );
}
