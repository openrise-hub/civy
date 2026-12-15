"use client";

import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";
import {
  clampColorToContrast,
  clampHslToContrast,
  clampSurfaceHexToContrast,
  clampSurfaceHslToContrast,
  getAccessibleSurfaceSwatches,
  getAccessibleSwatches,
  getSurfaceAdaptiveContrast,
  hexToHsl,
  MIN_WCAG_AA,
  minContrastAcrossSurfaces,
  normalizeOpaqueHex,
} from "@/lib/color-contrast-engine";
import {
  type ContrastPickerMode,
  drawContrastPlane,
  PLANE_HEIGHT,
  PLANE_WIDTH,
} from "./contrast-picker-canvas";

export interface ContrastColorPickerProps {
  value: string;
  surfaces: readonly string[];
  surfaceLabel: string;
  mode?: ContrastPickerMode;
  minRatio?: number;
  onChange: (hex: string) => void;
}

const HUE_GRADIENT =
  "linear-gradient(to right, #ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)";

function clampSlByMode(params: {
  hue: number;
  s: number;
  l: number;
  surfaces: readonly string[];
  minRatio: number;
  mode: ContrastPickerMode;
}) {
  return params.mode === "surface"
    ? clampSurfaceHslToContrast(params.hue, params.s, params.l, params.minRatio)
    : clampHslToContrast(params.hue, params.s, params.l, params.surfaces, params.minRatio);
}

function clampHexByMode(
  hex: string,
  surfaces: readonly string[],
  minRatio: number,
  mode: ContrastPickerMode,
) {
  return mode === "surface"
    ? clampSurfaceHexToContrast(hex, minRatio)
    : clampColorToContrast(hex, surfaces, minRatio);
}

function measureContrast(
  hex: string,
  surfaces: readonly string[],
  mode: ContrastPickerMode,
): number {
  return mode === "surface"
    ? getSurfaceAdaptiveContrast(hex)
    : minContrastAcrossSurfaces(hex, surfaces);
}

function resolveDeltaForKey(key: string): { ds: number; dl: number } | null {
  switch (key) {
    case "ArrowLeft":
      return { ds: -0.04, dl: 0 };
    case "ArrowRight":
      return { ds: 0.04, dl: 0 };
    case "ArrowUp":
      return { ds: 0, dl: 0.04 };
    case "ArrowDown":
      return { ds: 0, dl: -0.04 };
    default:
      return null;
  }
}

function ContrastPlaneCanvas({
  activeHue,
  valS,
  valL,
  normalizedValue,
  surfaces,
  surfaceLabel,
  minRatio,
  mode,
  onPickSl,
}: {
  activeHue: number;
  valS: number;
  valL: number;
  normalizedValue: string;
  surfaces: readonly string[];
  surfaceLabel: string;
  minRatio: number;
  mode: ContrastPickerMode;
  onPickSl: (s: number, l: number) => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    drawContrastPlane(ctx, activeHue, surfaces, minRatio, mode);
  }, [activeHue, minRatio, mode, surfaces]);

  const emitFromPoint = (clientX: number, clientY: number): void => {
    const box = planeRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;
    const s = Math.max(0, Math.min(1, (clientX - box.left) / box.width));
    const l = Math.max(0, Math.min(1, 1 - (clientY - box.top) / box.height));
    onPickSl(s, l);
  };

  return (
    <div
      ref={planeRef}
      role="slider"
      tabIndex={0}
      aria-label={t("contrastPlaneAria", { surface: surfaceLabel })}
      aria-valuemin={minRatio}
      aria-valuemax={21}
      aria-valuenow={Math.round(valL * 100)}
      onPointerDown={(e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        emitFromPoint(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current) emitFromPoint(e.clientX, e.clientY);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
      onKeyDown={(e) => {
        const delta = resolveDeltaForKey(e.key);
        if (!delta) return;
        e.preventDefault();
        onPickSl(valS + delta.ds, valL + delta.dl);
      }}
      className="relative overflow-hidden rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <canvas
        ref={canvasRef}
        width={PLANE_WIDTH}
        height={PLANE_HEIGHT}
        className="block h-36 w-full cursor-crosshair touch-none select-none"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(11,18,21,0.85)]"
        style={{
          left: `${String(valS * 100)}%`,
          top: `${String((1 - valL) * 100)}%`,
          backgroundColor: normalizedValue,
        }}
      />
    </div>
  );
}

function SwatchAndHexFooter({
  swatches,
  normalizedValue,
  hexInput,
  minRatio,
  adjustedHint,
  onSelectSwatch,
  onHexInputChange,
  onCommitHex,
}: {
  swatches: readonly string[];
  normalizedValue: string;
  hexInput: string;
  minRatio: number;
  adjustedHint: boolean;
  onSelectSwatch: (swatch: string) => void;
  onHexInputChange: (next: string) => void;
  onCommitHex: () => void;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("quickColorsAria")}>
        {swatches.map((swatch) => {
          const active = swatch === normalizedValue;
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => {
                onSelectSwatch(swatch);
              }}
              aria-label={t("selectSwatchAria", { swatch })}
              className={`size-6 rounded-full border transition-transform hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 ${
                active ? "ring-2 ring-primary ring-offset-2 border-foreground" : "border-border"
              }`}
              style={{ backgroundColor: swatch }}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-8 shrink-0 rounded-md border border-border"
          style={{ backgroundColor: normalizedValue }}
        />
        <input
          type="text"
          value={hexInput}
          aria-label={t("hexValueAria")}
          onChange={(e) => {
            onHexInputChange(e.target.value);
          }}
          onBlur={onCommitHex}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onCommitHex();
            }
          }}
          maxLength={7}
          className="h-8 w-28 rounded-md border border-input bg-background px-2.5 font-mono text-xs uppercase text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        {adjustedHint ? (
          <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
            {t("contrastAdjusted", { ratio: minRatio })}
          </span>
        ) : null}
      </div>
    </>
  );
}

function ContrastStatusHeader({
  surfaceLabel,
  ratio,
}: {
  surfaceLabel: string;
  ratio: number;
}): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const ratioTier = ratio >= 7 ? "AAA" : "AA";
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-muted-foreground font-medium text-foreground">
        {t("checkedOnSurface", { surface: surfaceLabel })}
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
        <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
        <span>
          {ratio.toFixed(1)}:1 · {ratioTier}
        </span>
      </span>
    </div>
  );
}

export function ContrastColorPicker({
  value,
  surfaces,
  surfaceLabel,
  mode = "foreground",
  minRatio = MIN_WCAG_AA,
  onChange,
}: ContrastColorPickerProps): React.JSX.Element {
  const t = useTranslations("editor.sidebar");
  const normalizedValue = normalizeOpaqueHex(value);
  const [valH, valS, valL] = hexToHsl(normalizedValue);
  const [customHue, setCustomHue] = useState<number | null>(null);
  const activeHue = valS > 0.03 ? valH : (customHue ?? valH);

  const [editingHex, setEditingHex] = useState<string | null>(null);
  const [adjustedHint, setAdjustedHint] = useState(false);
  const ratio = measureContrast(normalizedValue, surfaces, mode);

  const swatches = useMemo(
    () =>
      mode === "surface"
        ? getAccessibleSurfaceSwatches(minRatio)
        : getAccessibleSwatches(surfaces, minRatio),
    [minRatio, mode, surfaces],
  );

  const commitHexDraft = (): void => {
    const cleaned = (editingHex ?? normalizedValue).trim();
    setEditingHex(null);
    if (!/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(cleaned)) return;
    const prefixed = cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
    const result = clampHexByMode(prefixed, surfaces, minRatio, mode);
    setAdjustedHint(result.clamped && normalizeOpaqueHex(prefixed) !== result.hex);
    onChange(result.hex);
  };

  return (
    <div className="space-y-3">
      <ContrastStatusHeader surfaceLabel={surfaceLabel} ratio={ratio} />

      <ContrastPlaneCanvas
        activeHue={activeHue}
        valS={valS}
        valL={valL}
        normalizedValue={normalizedValue}
        surfaces={surfaces}
        surfaceLabel={surfaceLabel}
        minRatio={minRatio}
        mode={mode}
        onPickSl={(s, l) => {
          const clamped = clampSlByMode({ hue: activeHue, s, l, surfaces, minRatio, mode });
          setEditingHex(null);
          setAdjustedHint(false);
          setCustomHue(activeHue);
          onChange(clamped.hex);
        }}
      />

      <input
        type="range"
        min={0}
        max={359}
        value={activeHue}
        aria-label={t("hueAria")}
        onChange={(e) => {
          const nextHue = Number(e.target.value);
          setCustomHue(nextHue);
          const clamped = clampSlByMode({ hue: nextHue, s: Math.max(0.15, valS), l: valL, surfaces, minRatio, mode });
          setEditingHex(null);
          setAdjustedHint(false);
          onChange(clamped.hex);
        }}
        className="h-3 w-full cursor-pointer appearance-none rounded-full border border-border/60"
        style={{ background: HUE_GRADIENT }}
      />

      <SwatchAndHexFooter
        swatches={swatches}
        normalizedValue={normalizedValue}
        hexInput={editingHex ?? normalizedValue}
        minRatio={minRatio}
        adjustedHint={adjustedHint}
        onSelectSwatch={(swatch) => {
          setEditingHex(null);
          setAdjustedHint(false);
          setCustomHue(hexToHsl(swatch)[0]);
          onChange(swatch);
        }}
        onHexInputChange={setEditingHex}
        onCommitHex={commitHexDraft}
      />
    </div>
  );
}
