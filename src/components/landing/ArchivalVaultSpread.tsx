"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { layerSrc, layerSrcSet } from "./layer-src";
import { useParallaxTrack } from "./useParallaxScene";
import { useScrollReveal } from "./useScrollReveal";

type InspectorTab = "diff" | "import";

interface SnapshotSpec {
  id: string;
  label: string;
  summary: string;
  source: string;
  change: string;
  removedLine: string;
  addedLine: string;
  metaLine: string;
}

const SNAPSHOT_IDS = ["v3", "v2", "v1"] as const;
const IMPORT_ROW_KEYS = ["timeline", "identity", "skills"] as const;

function InspectorModeTabs({
  tab,
  onSelectTab,
}: {
  tab: InspectorTab;
  onSelectTab: (next: InspectorTab) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.capabilities");

  return (
    <div
      className="relative grid grid-cols-2 rounded-lg bg-[#EDEAE1] p-0.5"
      role="tablist"
      aria-label={t("vaultModeAria")}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0.5 start-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          tab === "import" ? "translate-x-full rtl:-translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        type="button"
        role="tab"
        aria-selected={tab === "diff"}
        onClick={() => { onSelectTab("diff"); }}
        className={`relative z-10 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
          tab === "diff" ? "text-[#0B1215]" : "text-[#38474E]"
        }`}
      >
        {t("tabDiff")}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "import"}
        onClick={() => { onSelectTab("import"); }}
        className={`relative z-10 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
          tab === "import" ? "text-[#0B1215]" : "text-[#38474E]"
        }`}
      >
        {t("tabImport")}
      </button>
    </div>
  );
}

function RevisionDiffInspector({
  snapshot,
  importRows,
  tab,
  onSelectTab,
}: {
  snapshot: SnapshotSpec;
  importRows: readonly { source: string; field: string; mapped: string }[];
  tab: InspectorTab;
  onSelectTab: (next: InspectorTab) => void;
}): React.JSX.Element {
  const t = useTranslations("landing.capabilities");
  const { containerRef, mediaRef } = useParallaxTrack<HTMLDivElement, HTMLImageElement>(24, 1.06);

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-[360px] items-center justify-center overflow-hidden bg-[#101C1F] p-5 sm:p-9 lg:col-span-7 lg:min-h-[460px]"
    >
      <img
        ref={mediaRef}
        src={layerSrc("s4-scene.webp")}
        srcSet={layerSrcSet("s4-scene.webp")}
        sizes="(min-width: 1024px) 58vw, 100vw"
        alt={t("vaultAlt")}
        loading="eager"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="civy-vault-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E5E3DB] bg-white p-5 text-[#0B1215] shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DB] pb-3.5">
          <span className="text-sm font-bold text-[#0B1215]">
            {t("snapshotLabel", { label: snapshot.label })}
          </span>
          <InspectorModeTabs tab={tab} onSelectTab={onSelectTab} />
        </div>

        {tab === "diff" ? (
          <div key={`${snapshot.id}-diff`} className="civy-price-pop mt-4 space-y-3">
            <div className="rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] px-3.5 py-2.5 text-sm text-[#38474E] line-through">
              {snapshot.removedLine}
            </div>
            <div className="rounded-xl border border-[#059669]/25 bg-[#059669]/10 px-3.5 py-3 text-sm font-medium text-[#0B1215]">
              {snapshot.addedLine}
            </div>
            <p className="text-xs font-medium text-[#38474E]">{snapshot.metaLine}</p>
          </div>
        ) : (
          <div key="import-preview" className="civy-price-pop mt-4 space-y-2.5">
            {importRows.map((row) => (
              <div
                key={row.field}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] px-3.5 py-2.5 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#0B1215]">{row.field}</div>
                  <div className="text-xs text-[#38474E]">{row.source}</div>
                </div>
                <span className="text-xs font-semibold text-[#059669]">{row.mapped}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function useVaultInspectorData(t: ReturnType<typeof useTranslations>) {
  const snapshots = useMemo<SnapshotSpec[]>(
    () =>
      SNAPSHOT_IDS.map((id) => ({
        id,
        label: t(`snapshots.${id}Label`),
        summary: t(`snapshots.${id}Summary`),
        source: t(`snapshots.${id}Source`),
        change: t(`snapshots.${id}Change`),
        removedLine: t(`snapshots.${id}Removed`),
        addedLine: t(`snapshots.${id}Added`),
        metaLine: t(`snapshots.${id}Meta`),
      })),
    [t],
  );

  const importRows = useMemo(
    () =>
      IMPORT_ROW_KEYS.map((key) => ({
        field: t(`importRows.${key}Field`),
        source: t(`importRows.${key}Source`),
        mapped: t(`importRows.${key}Mapped`),
      })),
    [t],
  );

  return { snapshots, importRows };
}

export function ArchivalVaultSpread(): React.JSX.Element {
  const t = useTranslations("landing.capabilities");
  const { ref, revealed } = useScrollReveal<HTMLDivElement>();
  const [activeVersion, setActiveVersion] = useState<string>("v3");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("diff");
  const { snapshots, importRows } = useVaultInspectorData(t);

  const snapshot = snapshots.find((item) => item.id === activeVersion) ?? snapshots[0];
  if (!snapshot) return <div ref={ref} />;

  return (
    <div
      ref={ref}
      data-revealed={revealed}
      className="civy-reveal grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E5E3DB] bg-white lg:grid-cols-12"
    >
      <div className="flex flex-col justify-between gap-6 p-6 sm:p-9 lg:col-span-5">
        <div className="space-y-4">
          <h2
            className="text-3xl font-extrabold tracking-[-0.035em] text-[#0B1215] sm:text-4xl"
            style={{ fontFamily: "var(--font-civy-display), 'Helvetica Neue', Arial, sans-serif" }}
          >
            {t("vaultHeading")}
          </h2>
          <p className="text-base leading-relaxed text-[#38474E]">
            {t("vaultSubtitle")}
          </p>
        </div>

        <div className="space-y-3 border-t border-[#E5E3DB] pt-5">
          <div className="space-y-2" role="tablist" aria-label={t("vaultHistoryAria")}>
            {snapshots.map((item) => {
              const selected = activeVersion === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveVersion(item.id);
                    setInspectorTab("diff");
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-start text-sm transition-colors duration-150 ${
                    selected
                      ? "bg-[#0B1215] font-semibold text-[#F7F6F2]"
                      : "bg-[#F7F6F2] font-medium text-[#38474E] hover:bg-[#EDEAE1] hover:text-[#0B1215]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-xs font-semibold text-[#059669]">
                    {item.change}
                  </span>
                </button>
              );
            })}
          </div>

          <div key={snapshot.id} className="civy-price-pop rounded-xl border border-[#E5E3DB] bg-[#F7F6F2] p-4">
            <div className="text-xs font-semibold text-[#059669]">{snapshot.source}</div>
            <p className="mt-1 text-sm leading-relaxed text-[#0B1215]">{snapshot.summary}</p>
          </div>
        </div>
      </div>

      <RevisionDiffInspector
        snapshot={snapshot}
        importRows={importRows}
        tab={inspectorTab}
        onSelectTab={setInspectorTab}
      />
    </div>
  );
}
