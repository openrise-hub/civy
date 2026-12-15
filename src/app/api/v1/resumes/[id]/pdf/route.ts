import { NextResponse } from "next/server";
import { authenticateProBearerUser } from "@/lib/api/bearer-auth";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { getAppUrl } from "@/lib/edition";
import { renderResumePdfBuffer } from "@/lib/mcp/pdf-export";
import { hydrateRow } from "@/lib/mcp/resume-queries";
import { isUuid } from "@/lib/resumes/defaults";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PDF_RATE_LIMIT = { maxRequests: 20, windowMs: 60_000 } as const;

interface RouteContext {
  params: Promise<{ id: string }>;
}

function buildAuthFailureResponse(status: 401 | 403): NextResponse {
  if (status === 401) {
    return NextResponse.json(
      { error: "Unauthorized" },
      {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Bearer realm="civy-mcp"',
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return NextResponse.json(
    {
      error: "Civy Pro subscription is required to export PDFs via API.",
      upgradeUrl: `${getAppUrl()}/upgrade`,
    },
    {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid resume ID" }, { status: 400 });
  }

  const auth = await authenticateProBearerUser(request);
  if (!auth.ok) return buildAuthFailureResponse(auth.status);

  const rate = checkRateLimit(`pdf:${auth.userId}`, PDF_RATE_LIMIT);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many PDF export requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resumes")
    .select("id, title, is_public, data")
    .eq("id", id)
    .eq("user_id", auth.userId)
    .is("deleted_at", null)
    .single();

  if (error) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  try {
    const hydrated = hydrateRow(data);
    const { buffer, filename } = await renderResumePdfBuffer(hydrated);
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to render PDF" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
