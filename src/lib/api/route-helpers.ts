import { NextResponse } from "next/server";
import type { z } from "zod";
import { consumeUserAiCredits, refundUserAiCredits } from "@/lib/ai/quota";
import { getUser } from "@/lib/auth/actions";
import { checkRateLimit, type RateLimitConfig } from "./rate-limit";

const DEFAULT_AI_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 20,
  windowMs: 60_000,
};

const MAX_JSON_BODY_BYTES = 128_000;

export type ParsedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse };

export async function parseJsonBody(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<ParsedJsonResult> {
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request body" }, { status: 400 }),
    };
  }

  if (rawText.length > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Payload too large" }, { status: 413 }),
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 }),
    };
  }
}

export interface AiRouteOptions<TSchema extends z.ZodType, TResult> {
  request: Request;
  routeKey: string;
  schema: TSchema;
  errorCode: string;
  rateLimit?: RateLimitConfig;
  execute: (input: z.infer<TSchema>) => Promise<TResult | null>;
}

async function executeWithQuota<TInput, TResult>(params: {
  userId: string;
  routeKey: string;
  errorCode: string;
  input: TInput;
  execute: (input: TInput) => Promise<TResult | null>;
}): Promise<NextResponse> {
  const { userId, routeKey, errorCode, input, execute } = params;
  const quota = await consumeUserAiCredits(userId, routeKey);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: "aiQuotaExceeded",
        used: quota.snapshot.used,
        limit: quota.snapshot.limit,
        remaining: 0,
        isPremium: quota.snapshot.isPremium,
        resetsAt: quota.snapshot.resetsAt,
      },
      { status: 402 },
    );
  }

  try {
    const result = await execute(input);
    if (!result) {
      await refundUserAiCredits(userId, routeKey);
      return NextResponse.json({ error: errorCode }, { status: 500 });
    }
    return NextResponse.json(result, {
      headers: {
        "X-AI-Credits-Remaining": String(quota.snapshot.remaining),
        "X-AI-Credits-Limit": String(quota.snapshot.limit),
      },
    });
  } catch (error) {
    await refundUserAiCredits(userId, routeKey);
    console.error(`AI route ${routeKey} failed:`, error);
    return NextResponse.json({ error: errorCode }, { status: 500 });
  }
}

export async function handleAiRoute<TSchema extends z.ZodType, TResult>({
  request,
  routeKey,
  schema,
  errorCode,
  rateLimit = DEFAULT_AI_RATE_LIMIT,
  execute,
}: AiRouteOptions<TSchema, TResult>): Promise<NextResponse> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`ai:${routeKey}:${user.id}`, rateLimit);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validated = schema.safeParse(parsedBody.data);
  if (!validated.success) {
    return NextResponse.json({ error: errorCode }, { status: 400 });
  }

  return executeWithQuota({
    userId: user.id,
    routeKey,
    errorCode,
    input: validated.data,
    execute,
  });
}
