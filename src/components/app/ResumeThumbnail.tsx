"use client";

import type * as React from "react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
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
}

export const ResumeThumbnail = memo(function ResumeThumbnailInner({
  resume,
  record,
  templateOverride,
  className = "",
  insetPadding = 16,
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
      metadata: {
        ...base.metadata,
        template: templateOverride,
      },
    };
  }, [resume, record, templateOverride]);

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden select-none pointer-events-none ${className}`}
    >
      {hydrated ? (
        <div
          className="absolute top-3 left-1/2 origin-top civy-paper-shadow"
          style={{
            width: `${String(SHEET_WIDTH)}px`,
            transform: `translateX(-50%) scale(${String(scale)})`,
          }}
        >
          <ResumePreview resume={hydrated} />
        </div>
      ) : null}
    </div>
  );
});
