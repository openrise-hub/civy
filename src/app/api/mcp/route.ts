import { NextResponse } from "next/server";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { authenticateProBearerUser } from "@/lib/api/bearer-auth";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { getAppUrl } from "@/lib/edition";
import { createCivyMcpServer } from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MCP_BODY_BYTES = 200_000;
const MCP_RATE_LIMIT = { maxRequests: 60, windowMs: 60_000 } as const;

function methodNotAllowedResponse(): NextResponse {
  return NextResponse.json(
    {
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    },
    {
      status: 405,
      headers: {
        Allow: "POST",
        "Cache-Control": "no-store",
      },
    },
  );
}

function getDeclaredContentLength(request: Request): number | null {
  const header = request.headers.get("content-length");
  if (!header) return null;
  const parsed = Number.parseInt(header, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function POST(request: Request): Promise<Response> {
  const auth = await authenticateProBearerUser(request);
  if (!auth.ok) {
    if (auth.status === 401) {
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
        error: "Civy Pro subscription is required to use the Civy MCP server.",
        upgradeUrl: `${getAppUrl()}/upgrade`,
      },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const rate = checkRateLimit(`mcp:${auth.userId}`, MCP_RATE_LIMIT);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many MCP requests. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const declaredLength = getDeclaredContentLength(request);
  if (declaredLength !== null && declaredLength > MAX_MCP_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds 200 KB limit" },
      {
        status: 413,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const server = createCivyMcpServer(auth.userId);
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    maxRequestBodySize: MAX_MCP_BODY_BYTES,
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } finally {
    await server.close();
  }
}

export function GET(): NextResponse {
  return methodNotAllowedResponse();
}

export function DELETE(): NextResponse {
  return methodNotAllowedResponse();
}
