"use client";

import type * as React from "react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { computeResumeReadiness } from "@/lib/resumes/readiness";
import { ResumePreview } from "@/components/preview/ResumePreview";
import type { Resume } from "@/types/resume";

const SHEET_WIDTH = 794;

interface ResumeThumbnailProps {
  resume?: Resume;
  record?: {
    id: string;
    title: string;
    isPublic: boolean;
    data: Record<string, unknown> | null | undefined;
  };
  templateOverride?: string;
  className?: string;
  insetPadding?: number;
  hoverLift?: boolean;
}

function BlankSheetWireframe({ templateName }: { templateName: string }): React.JSX.Element {
  return (
    <div className="flex flex-col gap-8 bg-white px-14 pt-16 pb-20 text-[#0b1215]" style={{ width: SHEET_WIDTH, minHeight: 1123 }}>
      <div className="space-y-3 border-b border-[#e5e3db] pb-8">
        <div className="h-7 w-72 rounded bg-[#0b1215]/12" />
        <div className="h-4 w-48 rounded bg-[#059669]/25" />
        <div className="flex gap-4 pt-2">
          <div className="h-3 w-32 rounded bg-[#0b1215]/8" />
          <div className="h-3 w-28 rounded bg-[#0b1215]/8" />
          <div className="h-3 w-36 rounded bg-[#0b1215]/8" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-3.5 w-36 rounded bg-[#059669]/30" />
        <div className="space-y-2.5">
          <div className="h-3 w-full rounded bg-[#0b1215]/8" />
          <div className="h-3 w-11/12 rounded bg-[#0b1215]/8" />
          <div className="h-3 w-4/5 rounded bg-[#0b1215]/8" />
        </div>
      </div>

      <div className="space-y-5 pt-2">
        <div className="h-3.5 w-44 rounded bg-[#059669]/30" />
        <div className="space-y-3">
          <div className="flex justify-between">
            <div className="h-4 w-56 rounded bg-[#0b1215]/12" />
            <div className="h-3.5 w-28 rounded bg-[#0b1215]/8" />
          </div>
          <div className="h-3 w-full rounded bg-[#0b1215]/7" />
          <div className="h-3 w-10/12 rounded bg-[#0b1215]/7" />
        </div>
        <div className="space-y-3 pt-2">
          <div className="flex justify-between">
            <div className="h-4 w-52 rounded bg-[#0b1215]/12" />
            <div className="h-3.5 w-24 rounded bg-[#0b1215]/8" />
          </div>
          <div className="h-3 w-full rounded bg-[#0b1215]/7" />
          <div className="h-3 w-9/12 rounded bg-[#0b1215]/7" />
        </div>
      </div>

      <div className="mt-auto pt-6 text-right text-lg font-medium tracking-tight text-[#38474e]/45">
        {templateName}
      </div>
    </div>
  );
}

export const ResumeThumbnail = memo(function ResumeThumbnailInner({
  resume,
  record,
  templateOverride,
  className = "",
  insetPadding = 16,
  hoverLift = false,
}: ResumeThumbnailProps): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.28);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const update = (): void => {
      const available = Math.max(80, el.clientWidth - insetPadding * 2);
      setScale(available / SHEET_WIDTH);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => { observer.disconnect(); };
  }, [insetPadding]);

  const hydrated = useMemo<Resume | null>(() => {
    const base =
      resume ??
      (record
        ? hydrateResumeFromRecord({
            id: record.id,
            title: record.title,
            isPublic: record.isPublic,
            data: record.data ?? {},
          })
        : null);

    if (!base) return null;
    if (!templateOverride) return base;
    return {
      ...base,
      metadata: { ...base.metadata, template: templateOverride },
    };
  }, [resume, record, templateOverride]);

  const isBlank = useMemo(() => (hydrated ? computeResumeReadiness(hydrated).isBlank : false), [hydrated]);

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden select-none pointer-events-none ${className}`}
    >
      {hydrated ? (
        <div className={`absolute top-3 left-1/2 -translate-x-1/2 ${hoverLift ? "civy-sheet-glide" : ""}`}>
          <div
            className="origin-top civy-paper-shadow"
            style={{
              width: `${String(SHEET_WIDTH)}px`,
              transform: `scale(${String(scale)})`,
            }}
          >
            {isBlank ? (
              <BlankSheetWireframe templateName={hydrated.metadata.template || "Modern"} />
            ) : (
              <div className="-mt-4">
                <ResumePreview resume={hydrated} />
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
});
