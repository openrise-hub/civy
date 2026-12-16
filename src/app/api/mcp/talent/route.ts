import { NextResponse } from "next/server";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createTalentDiscoveryMcpServer } from "@/lib/mcp/talent-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TALENT_MCP_BYTES = 65_536;
const TALENT_MCP_RATE_LIMIT = { maxRequests: 60, windowMs: 60_000 } as const;

function methodNotAllowedResponse(): NextResponse {
  return NextResponse.json(
    {
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    },
    {
      status: 405,
      headers: { Allow: "POST", "Cache-Control": "no-store" },
    },
  );
}

function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp ?? "unknown";
}

function getDeclaredContentLength(request: Request): number | null {
  const header = request.headers.get("content-length");
  if (!header) return null;
  const parsed = Number.parseInt(header, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function POST(request: Request): Promise<Response> {
  const ip = extractClientIp(request);
  const rate = checkRateLimit(`mcp-talent:${ip}`, TALENT_MCP_RATE_LIMIT);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many discovery requests. Please try again shortly." },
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
  if (declaredLength !== null && declaredLength > MAX_TALENT_MCP_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds 64 KB limit" },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  const server = createTalentDiscoveryMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    maxRequestBodySize: MAX_TALENT_MCP_BYTES,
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
      { status: 500, headers: { "Cache-Control": "no-store" } },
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
