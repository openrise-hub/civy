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
  "MODEL",
  "HEAVY_MODEL",
  "AI_MODEL",
  "AI_HEAVY_MODEL",
  "GEMINI_API_KEY",
  "GOOGLE_AI_API_KEY",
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

interface ParsedRequestBody {
  model?: string;
  system_instruction?: { parts?: { text?: string }[] };
  generationConfig?: { maxOutputTokens?: number; responseMimeType?: string };
}

function parseBodyJson(init: RequestInit | undefined): ParsedRequestBody {
  const raw = typeof init?.body === "string" ? init.body : "{}";
  return JSON.parse(raw) as ParsedRequestBody;
}

describe("AI client provider and tier routing", () => {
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

  it("routes standard calls to MODEL and heavy calls to HEAVY_MODEL on Gemini", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.MODEL = "gemini-3.5-flash-lite";
    process.env.HEAVY_MODEL = "gemini-3.8-flash";

    mockFetchWithTimeout
      .mockResolvedValueOnce(
        okJsonResponse({
          candidates: [{ content: { parts: [{ text: "Sharpened bullet" }] } }],
        }),
      )
      .mockResolvedValueOnce(
        okJsonResponse({
          candidates: [{ content: { parts: [{ text: '{"score":91}' }] } }],
        }),
      );

    const standardOut = await callAI("Rewrite this", "System prompt", 420);
    expect(standardOut).toBe("Sharpened bullet");

    const [stdUrl, stdInit] = mockFetchWithTimeout.mock.calls[0] ?? [];
    expect(stdUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    const stdHeaders = stdInit?.headers as Record<string, string>;
    expect(stdHeaders["x-goog-api-key"]).toBe("test-gemini-key");
    const stdBody = parseBodyJson(stdInit);
    expect(stdBody.system_instruction?.parts?.[0]?.text).toBe("System prompt");
    expect(stdBody.generationConfig?.maxOutputTokens).toBe(420);

    const schema = z.object({ score: z.number() });
    const heavyOut = await callAndValidate(schema, "Audit resume", "JSON only", 900, {
      retries: 1,
      tier: "heavy",
    });
    expect(heavyOut).toEqual({ score: 91 });

    const [heavyUrl, heavyInit] = mockFetchWithTimeout.mock.calls[1] ?? [];
    expect(heavyUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
    );
    expect(parseBodyJson(heavyInit).generationConfig?.responseMimeType).toBe("application/json");
  });

  it("falls back safely to OPENROUTER_MODEL when direct MODEL lacks vendor prefix", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.OPENROUTER_API_KEY = "test-or-key";
    process.env.MODEL = "gemini-3.5-flash-lite";
    process.env.OPENROUTER_MODEL = "openai/gpt-4o-mini";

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
    expect(parseBodyJson(mockFetchWithTimeout.mock.calls[1]?.[1]).model).toBe(
      "openai/gpt-4o-mini",
    );
  });

  it("uses HEAVY_MODEL for OpenRouter when configured with vendor/model syntax", async () => {
    process.env.AI_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "test-or-key";
    process.env.MODEL = "anthropic/claude-haiku";
    process.env.HEAVY_MODEL = "anthropic/claude-sonnet";

    mockFetchWithTimeout.mockResolvedValueOnce(
      okJsonResponse({
        choices: [{ message: { content: "Heavy OpenRouter" } }],
      }),
    );

    const out = await callAI("Prompt", "System", 800, { tier: "heavy" });
    expect(out).toBe("Heavy OpenRouter");
    expect(parseBodyJson(mockFetchWithTimeout.mock.calls[0]?.[1]).model).toBe(
      "anthropic/claude-sonnet",
    );
  });
});
