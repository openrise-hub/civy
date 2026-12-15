"use client";

import type * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowUpRight, EyeIcon, Globe, Link2 } from "lucide-react";
import { ResumeThumbnail } from "@/components/app/ResumeThumbnail";
import type { Resume } from "@/types/resume";
import type { ResumeListItem } from "@/lib/resumes/queries";

export function ResumeCardThumbnailLink({
  resume,
  hydratedResume,
  templateLabel,
  viewCount,
  onCopyLink,
}: {
  resume: ResumeListItem;
  hydratedResume: Resume;
  templateLabel: string;
  viewCount: number | undefined;
  onCopyLink: () => void;
}): React.JSX.Element {
  const t = useTranslations("dashboard");
  const openTarget = resume.title || t("resumeFallback");

  return (
    <div className="relative h-56 w-full overflow-hidden border-b border-border/70 bg-[var(--civy-desk)]">
      <Link
        href={`/editor/${resume.id}`}
        className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label={t("openResumeAria", { title: openTarget })}
      >
        <ResumeThumbnail resume={hydratedResume} className="h-full w-full" insetPadding={20} hoverLift />
      </Link>

      <div className="pointer-events-none absolute top-2.5 start-2.5 inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-2xs">
        {templateLabel}
      </div>

      {resume.is_public ? (
        <div className="pointer-events-none absolute top-2.5 end-2.5 inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground shadow-2xs">
          <Globe className="size-3 text-primary" />
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <EyeIcon className="size-3 opacity-70" />
              {viewCount.toLocaleString()}
            </span>
          ) : (
            <span>{t("liveBadge")}</span>
          )}
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden [@media(hover:hover)_and_(pointer:fine)]:flex items-center justify-end gap-1.5 bg-gradient-to-t from-black/35 via-black/10 to-transparent px-3 pt-6 pb-2.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        {resume.is_public && resume.slug ? (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onCopyLink(); }}
            className="pointer-events-auto civy-press inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#0b1215]/85 px-2.5 py-1 text-[11px] font-medium text-[#f7f6f2] backdrop-blur-sm hover:bg-[#0b1215]"
          >
            <Link2 className="size-3" />
            {t("copyLink")}
          </button>
        ) : null}
        <Link
          href={`/editor/${resume.id}`}
          className="pointer-events-auto civy-press inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
        >
          {t("openAction")}
          <ArrowUpRight className="size-3 rtl:-scale-x-100" />
        </Link>
      </div>
    </div>
  );
}
