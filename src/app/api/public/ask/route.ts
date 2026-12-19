import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { answerCandidateQuestion } from "@/lib/ai/candidate-qa";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { parseJsonBody } from "@/lib/api/route-helpers";
import { loadPublicResumeForAsk } from "@/lib/resumes/discovery-queries";
import { publicAskRequestSchema } from "@/lib/resumes/discovery-schema";

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp ?? "unknown";
}

export async function POST(request: Request): Promise<NextResponse> {
  const parsedBody = await parseJsonBody(request, 8_192);
  if (!parsedBody.ok) return parsedBody.response;

  const validated = publicAskRequestSchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return NextResponse.json({ error: "invalidRequest" }, { status: 400 });
  }

  const clientIp = extractClientIp(request);
  const limit = checkRateLimit(`public-ask:${clientIp}:${validated.data.slug}`, {
    maxRequests: 12,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rateLimited" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const cookieStore = await cookies();
  const lookup = await loadPublicResumeForAsk(validated.data.slug, cookieStore);

  if (lookup.status === "not_found") {
    return NextResponse.json({ error: "notFound" }, { status: 404 });
  }
  if (lookup.status === "locked") {
    return NextResponse.json({ error: "locked" }, { status: 403 });
  }
  if (lookup.status === "qa_disabled") {
    return NextResponse.json({ error: "qaDisabled" }, { status: 403 });
  }

  const answer = await answerCandidateQuestion({
    dossierText: lookup.dossierText,
    question: validated.data.question,
    locale: validated.data.locale,
  });

  if (!answer) {
    return NextResponse.json({ error: "aiFailed" }, { status: 500 });
  }

  return NextResponse.json(answer);
}
