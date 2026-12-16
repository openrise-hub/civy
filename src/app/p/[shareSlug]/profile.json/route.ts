import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/edition";
import { renderProfileJsonLd } from "@/lib/resumes/discovery-format";
import { loadDiscoverableProfileBySlug } from "@/lib/resumes/discovery-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareSlug: string }> },
): Promise<NextResponse> {
  const { shareSlug } = await context.params;
  const profile = await loadDiscoverableProfileBySlug(shareSlug);
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const jsonLd = renderProfileJsonLd({
    slug: profile.slug,
    baseUrl: getAppUrl(),
    resume: profile.resume,
    meta: profile.meta,
  });

  return NextResponse.json(jsonLd, {
    status: 200,
    headers: {
      "Content-Type": "application/ld+json; charset=utf-8",
      "X-Robots-Tag": "noai, noimageai",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
