"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import type { Resume } from "@/types/resume";
import { ResumePreview } from "@/components/preview/ResumePreview";

const BASE_PAGE_WIDTH = 595;
const BASE_PAGE_HEIGHT = 842;

interface ScaledRealResumeProps {
  resume: Resume;
  activeSectionId?: string | null;
  cropRatio?: number;
}

export function ScaledRealResume({
  resume,
  activeSectionId,
  cropRatio = 0.88,
}: ScaledRealResumeProps): React.JSX.Element {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const update = (): void => {
      const width = el.clientWidth;
      if (width > 40) {
        setScale(width / BASE_PAGE_WIDTH);
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const visibleHeight = Math.round(BASE_PAGE_HEIGHT * cropRatio * scale);
  const isDark = resume.metadata.template === "dark";

  return (
    <div
      ref={hostRef}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: `${String(visibleHeight)}px`,
        backgroundColor: isDark ? "#0B1215" : "#F7F6F2",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          transformOrigin: "top left",
          pointerEvents: "none",
          width: `${String(BASE_PAGE_WIDTH)}px`,
          transform: `scale(${scale.toFixed(4)})`,
        }}
      >
        <ResumePreview resume={resume} activeSectionId={activeSectionId ?? null} />
      </div>
    </div>
  );
}
