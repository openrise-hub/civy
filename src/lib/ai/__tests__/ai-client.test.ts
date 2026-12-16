import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const mockFetchWithTimeout = vi.fn<
  (url: string, init?: RequestInit, timeoutMs?: number) => Promise<Response>
>();

vi.mock("@/lib/fetchTimeout", () => ({
  fetchWithTimeout: (url: string, init?: RequestInit, timeoutMs?: number) =>
    mockFetchWithTimeout(url, init, timeoutMs),
}));

import { callAI, callAndValidate } from "@/lib/ai-client";

const ENV_KEYS = [
  "AI_PROVIDER",
  "GEMINI_API_KEY",
  "GOOGLE_AI_API_KEY",
  "GEMINI_MODEL",
  "OPENROUTER_API_KEY",
  "OPENROUTER_MODEL",
] as const;

const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};

function okJsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

interface GeminiRequestShape {
  system_instruction?: { parts?: { text?: string }[] };
  generationConfig?: { maxOutputTokens?: number; responseMimeType?: string };
}

function parseBodyJson(init: RequestInit | undefined): GeminiRequestShape {
  const raw = typeof init?.body === "string" ? init.body : "{}";
  return JSON.parse(raw) as GeminiRequestShape;
}

describe("AI client provider routing", () => {
  beforeEach(() => {
    mockFetchWithTimeout.mockReset();
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
      Reflect.deleteProperty(process.env, key);
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const prev = savedEnv[key];
      if (prev === undefined) {
        Reflect.deleteProperty(process.env, key);
      } else {
        process.env[key] = prev;
      }
    }
  });

  it("calls Google AI Studio REST API with x-goog-api-key and defaults to gemini-3.5-flash-lite", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    mockFetchWithTimeout.mockResolvedValueOnce(
      okJsonResponse({
        candidates: [{ content: { parts: [{ text: "Sharpened bullet" }] } }],
      }),
    );

    const out = await callAI("Rewrite this", "System prompt", 420);
    expect(out).toBe("Sharpened bullet");
    expect(mockFetchWithTimeout).toHaveBeenCalledTimes(1);

    const [url, init] = mockFetchWithTimeout.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    const headers = init?.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("test-gemini-key");

    const parsedBody = parseBodyJson(init);
    expect(parsedBody.system_instruction?.parts?.[0]?.text).toBe("System prompt");
    expect(parsedBody.generationConfig?.maxOutputTokens).toBe(420);
  });

  it("sets responseMimeType application/json when running callAndValidate on Gemini", async () => {
    process.env.GOOGLE_AI_API_KEY = "alt-gemini-key";
    process.env.GEMINI_MODEL = "gemini-3.8-flash";
    mockFetchWithTimeout.mockResolvedValueOnce(
      okJsonResponse({
        candidates: [{ content: { parts: [{ text: '{"score":91}' }] } }],
      }),
    );

    const schema = z.object({ score: z.number() });
    const result = await callAndValidate(schema, "Score resume", "JSON only", 300, 1);
    expect(result).toEqual({ score: 91 });

    const [url, init] = mockFetchWithTimeout.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
    );
    const parsedBody = parseBodyJson(init);
    expect(parsedBody.generationConfig?.responseMimeType).toBe("application/json");
  });

  it("falls back to OpenRouter in auto mode when Gemini fails and OPENROUTER_API_KEY is present", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.OPENROUTER_API_KEY = "test-or-key";

    mockFetchWithTimeout
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      .mockResolvedValueOnce(
        okJsonResponse({
          choices: [{ message: { content: "Fallback answer" } }],
        }),
      );

    const out = await callAI("Prompt", "System", 250);
    expect(out).toBe("Fallback answer");
    expect(mockFetchWithTimeout).toHaveBeenCalledTimes(2);
    expect(mockFetchWithTimeout.mock.calls[1]?.[0]).toBe(
      "https://openrouter.ai/api/v1/chat/completions",
    );
  });

  it("respects explicit AI_PROVIDER=openrouter even when GEMINI_API_KEY is configured", async () => {
    process.env.AI_PROVIDER = "openrouter";
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.OPENROUTER_API_KEY = "test-or-key";
    process.env.OPENROUTER_MODEL = "openai/gpt-4o-mini";

    mockFetchWithTimeout.mockResolvedValueOnce(
      okJsonResponse({
        choices: [{ message: { content: "Forced OpenRouter" } }],
      }),
    );

    const out = await callAI("Prompt");
    expect(out).toBe("Forced OpenRouter");
    expect(mockFetchWithTimeout).toHaveBeenCalledTimes(1);
    expect(mockFetchWithTimeout.mock.calls[0]?.[0]).toBe(
      "https://openrouter.ai/api/v1/chat/completions",
    );
  });
});
