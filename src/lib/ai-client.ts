import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetchTimeout";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL = "openrouter/free";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const AI_TIMEOUT_MS = 25_000;
export const RETRY_DELAY_MS = 2_000;

export interface AiCallOptions {
  jsonMode?: boolean | undefined;
}

type AiProvider = "gemini" | "openrouter";

const openRouterResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z
          .object({
            content: z.string().nullable().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
});

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z
              .array(
                z.object({
                  text: z.string().optional(),
                }),
              )
              .optional(),
          })
          .optional(),
      }),
    )
    .optional(),
});

function readNonEmptyEnv(name: string): string | null {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : null;
}

function getOpenRouterModel(): string {
  return readNonEmptyEnv("OPENROUTER_MODEL") ?? DEFAULT_OPENROUTER_MODEL;
}

function resolveGeminiKey(): string | null {
  return readNonEmptyEnv("GEMINI_API_KEY") ?? readNonEmptyEnv("GOOGLE_AI_API_KEY");
}

function resolveGeminiModel(): string {
  return readNonEmptyEnv("GEMINI_MODEL") ?? DEFAULT_GEMINI_MODEL;
}

function resolveProviderOrder(): AiProvider[] {
  const configured = readNonEmptyEnv("AI_PROVIDER")?.toLowerCase();
  if (configured === "gemini") return ["gemini"];
  if (configured === "openrouter") return ["openrouter"];

  const hasGemini = resolveGeminiKey() !== null;
  const hasOpenRouter = readNonEmptyEnv("OPENROUTER_API_KEY") !== null;
  if (hasGemini) {
    return hasOpenRouter ? ["gemini", "openrouter"] : ["gemini"];
  }
  return ["openrouter"];
}

export async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function extractOpenRouterContent(payload: unknown): string | null {
  const parsed = openRouterResponseSchema.safeParse(payload);
  if (!parsed.success) return null;
  const content = parsed.data.choices?.[0]?.message?.content;
  return content && content.trim().length > 0 ? content : null;
}

function extractGeminiContent(payload: unknown): string | null {
  const parsed = geminiResponseSchema.safeParse(payload);
  if (!parsed.success) return null;
  const parts = parsed.data.candidates?.[0]?.content?.parts;
  if (!parts || parts.length === 0) return null;
  const joined = parts.map((p) => p.text ?? "").join("");
  return joined.trim().length > 0 ? joined : null;
}

async function callOpenRouter(
  prompt: string,
  system: string | undefined,
  maxTokens: number,
): Promise<string | null> {
  const key = readNonEmptyEnv("OPENROUTER_API_KEY");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }

  try {
    const res = await fetchWithTimeout(
      OPENROUTER_URL,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: getOpenRouterModel(),
          messages: [
            ...(system ? [{ role: "system", content: system }] : []),
            { role: "user", content: prompt },
          ],
          max_tokens: maxTokens,
        }),
      },
      AI_TIMEOUT_MS,
    );

    if (!res.ok) {
      console.error("OpenRouter request failed:", res.status);
      return null;
    }

    return extractOpenRouterContent(await res.json());
  } catch (error) {
    console.error("OpenRouter request error:", error);
    return null;
  }
}

async function callGemini(
  prompt: string,
  system: string | undefined,
  maxTokens: number,
  options?: AiCallOptions,
): Promise<string | null> {
  const apiKey = resolveGeminiKey();
  if (!apiKey) return null;

  const model = resolveGeminiModel();
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;
  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: maxTokens,
    ...(options?.jsonMode ? { responseMimeType: "application/json" } : {}),
  };

  const payload: Record<string, unknown> = {
    ...(system ? { system_instruction: { parts: [{ text: system }] } } : {}),
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig,
  };

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(payload),
      },
      AI_TIMEOUT_MS,
    );

    if (!res.ok) {
      console.error("Gemini request failed:", res.status);
      return null;
    }

    return extractGeminiContent(await res.json());
  } catch (error) {
    console.error("Gemini request error:", error);
    return null;
  }
}

export async function callAI(
  prompt: string,
  system?: string,
  maxTokens = 500,
  options?: AiCallOptions,
): Promise<string | null> {
  for (const provider of resolveProviderOrder()) {
    const output =
      provider === "gemini"
        ? await callGemini(prompt, system, maxTokens, options)
        : await callOpenRouter(prompt, system, maxTokens);
    if (output) return output;
  }
  return null;
}

function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(trimmed);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

function tryParseValidated<T>(schema: z.ZodType<T>, raw: string, attempt: number): T | null {
  try {
    const parsed: unknown = JSON.parse(extractJsonPayload(raw));
    const result = schema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    console.warn("AI returned invalid JSON on attempt", attempt + 1);
    return null;
  }
}

export async function callAndValidate<T>(
  schema: z.ZodType<T>,
  prompt: string,
  system: string,
  maxTokens = 500,
  retries = 3,
): Promise<T | null> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const raw = await callAI(prompt, system, maxTokens, { jsonMode: true });
    const validated = raw ? tryParseValidated(schema, raw, attempt) : null;
    if (validated !== null) return validated;

    if (attempt < retries - 1) {
      await sleep(RETRY_DELAY_MS);
    }
  }
  return null;
}
