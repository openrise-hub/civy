import type * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getPublicResumeAccess } from "@/lib/resumes/actions";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { getUnlockCookieName, sanitizeReferrerSource } from "@/lib/resumes/share-privacy";
import { trackPublicView, getResumeStats } from "@/lib/analytics/actions";
import { PublicExpiredNotice, PublicPasscodeGate } from "./PublicGateAndReview";
import { PublicResumeViewer } from "./PublicResumeViewer";

interface PageProps {
  params: Promise<{ shareSlug: string }>;
  searchParams: Promise<{ review?: string; src?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ shareSlug }, t] = await Promise.all([params, getTranslations("publicShare")]);
  const access = await getPublicResumeAccess({ slug: shareSlug });
  if (access.status === "not_found") {
    return { title: t("notFoundMetaTitle") };
  }
  if (access.status === "locked" || access.status === "expired") {
    return { title: `${access.title} | civy.live` };
  }

  const hydrated = hydrateResumeFromRecord({
    id: access.resume.id,
    title: access.resume.title,
    isPublic: true,
    data: access.resume.data,
  });

  const name = hydrated.personal.fullName.trim();
  const role = hydrated.personal.jobTitle?.trim();
  let headline = access.resume.title;
  if (name) {
    headline = role ? `${name} - ${role}` : name;
  }
  const title = `${headline} | civy.live`;
  const description = role
    ? t("descriptionWithRole", { name: name || t("defaultOwner"), role })
    : t("descriptionDefault", { headline });

  return {
    title,
    description,
    openGraph: { title, description, type: "profile" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function recordPublicViewContext(resumeId: string, src: string | undefined): Promise<void> {
  const headerStore = await headers();
  const referrer = sanitizeReferrerSource(headerStore.get("referer"), src ?? null);
  const country = (headerStore.get("x-vercel-ip-country") ?? headerStore.get("cf-ipcountry") ?? "")
    .trim()
    .toUpperCase()
    .slice(0, 8);
  await trackPublicView(resumeId, { referrer, ...(country ? { country } : {}) });
}

export default async function PublicResumePage({
  params,
  searchParams,
}: PageProps): Promise<React.JSX.Element> {
  const { shareSlug } = await params;
  const query = await searchParams;
  const cookieStore = await cookies();
  const unlockCookie = cookieStore.get(getUnlockCookieName(shareSlug))?.value;

  const access = await getPublicResumeAccess({
    slug: shareSlug,
    unlockCookie,
    reviewToken: query.review,
  });

  if (access.status === "not_found") notFound();
  if (access.status === "expired") return <PublicExpiredNotice title={access.title} />;
  if (access.status === "locked") {
    return <PublicPasscodeGate slug={shareSlug} title={access.title} />;
  }

  void recordPublicViewContext(access.resume.id, query.src);
  const stats = await getResumeStats(access.resume.id);

  return (
    <PublicResumeViewer
      resume={access.resume}
      slug={shareSlug}
      viewCount={stats.view ?? 0}
      reviewMode={access.reviewMode}
      reviewToken={access.reviewMode ? query.review : undefined}
      initialReviewNotes={access.reviewNotes}
    />
  );
}
