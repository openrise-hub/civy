import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/edition";
import { renderProfileLlmsTxt } from "@/lib/resumes/discovery-format";
import { loadDiscoverableProfileBySlug } from "@/lib/resumes/discovery-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareSlug: string }> },
): Promise<NextResponse> {
  const { shareSlug } = await context.params;
  const profile = await loadDiscoverableProfileBySlug(shareSlug);
  if (!profile) {
    return new NextResponse("Not found", { status: 404 });
  }

  const markdown = renderProfileLlmsTxt({
    slug: profile.slug,
    baseUrl: getAppUrl(),
    resume: profile.resume,
    meta: profile.meta,
  });

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noai, noimageai",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
