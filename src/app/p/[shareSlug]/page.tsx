import type * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicResume } from "@/lib/resumes/actions";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";
import { trackPublicView, getResumeStats } from "@/lib/analytics/actions";
import { PublicResumeViewer } from "./PublicResumeViewer";

interface PageProps {
  params: Promise<{ shareSlug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { shareSlug } = await params;
  const resume = await getPublicResume(shareSlug);
  if (!resume) {
    return { title: "Resume not found | civy.live" };
  }

  const hydrated = hydrateResumeFromRecord({
    id: resume.id,
    title: resume.title,
    isPublic: true,
    data: resume.data,
  });

  const name = hydrated.personal.fullName.trim();
  const role = hydrated.personal.jobTitle?.trim();
  let headline = resume.title;
  if (name) {
    headline = role ? `${name} - ${role}` : name;
  }
  const title = `${headline} | civy.live`;
  const description = role
    ? `View ${name || "this"} live resume (${role}) on civy.live.`
    : `View ${headline} live resume on civy.live.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicResumePage({ params }: PageProps): Promise<React.JSX.Element> {
  const { shareSlug } = await params;

  const resume = await getPublicResume(shareSlug);
  if (!resume) {
    notFound();
  }

  void trackPublicView(resume.id);

  const stats = await getResumeStats(resume.id);
  const viewCount = stats.view ?? 0;

  return <PublicResumeViewer resume={resume} viewCount={viewCount} />;
}
