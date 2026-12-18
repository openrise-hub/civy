import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetchTimeout";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL = "openrouter/free";
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_HEAVY_MODEL = "gemini-3.8-flash";
const AI_TIMEOUT_MS = 25_000;
export const RETRY_DELAY_MS = 2_000;

export type AiModelTier = "standard" | "heavy";

export interface AiCallOptions {
  jsonMode?: boolean | undefined;
  tier?: AiModelTier | undefined;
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

function resolveConfiguredModelRaw(tier: AiModelTier): string | null {
  const standard = readNonEmptyEnv("MODEL") ?? readNonEmptyEnv("AI_MODEL");
  if (tier === "heavy") {
    return readNonEmptyEnv("HEAVY_MODEL") ?? readNonEmptyEnv("AI_HEAVY_MODEL") ?? standard;
  }
  return standard;
}

function resolveDefaultGeminiModel(tier: AiModelTier): string {
  return tier === "heavy" ? DEFAULT_GEMINI_HEAVY_MODEL : DEFAULT_GEMINI_MODEL;
}

function resolveGeminiModel(tier: AiModelTier): string {
  const raw = resolveConfiguredModelRaw(tier);
  if (!raw) return resolveDefaultGeminiModel(tier);
  if (raw.startsWith("google/")) {
    const stripped = raw.slice("google/".length).trim();
    return stripped.length > 0 ? stripped : resolveDefaultGeminiModel(tier);
  }
  if (raw.includes("/")) return resolveDefaultGeminiModel(tier);
  return raw;
}

function resolveOpenRouterModel(tier: AiModelTier): string {
  const raw = resolveConfiguredModelRaw(tier);
  if (raw?.includes("/")) return raw;
  return readNonEmptyEnv("OPENROUTER_MODEL") ?? DEFAULT_OPENROUTER_MODEL;
}

function resolveGeminiKey(): string | null {
  return readNonEmptyEnv("GEMINI_API_KEY") ?? readNonEmptyEnv("GOOGLE_AI_API_KEY");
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
  tier: AiModelTier,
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
          model: resolveOpenRouterModel(tier),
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

  const model = resolveGeminiModel(options?.tier ?? "standard");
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
  const tier = options?.tier ?? "standard";
  for (const provider of resolveProviderOrder()) {
    const output =
      provider === "gemini"
        ? await callGemini(prompt, system, maxTokens, options)
        : await callOpenRouter(prompt, system, maxTokens, tier);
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

export interface CallAndValidateOptions {
  retries?: number | undefined;
  tier?: AiModelTier | undefined;
}

function normalizeValidateOptions(
  retriesOrOptions?: number | CallAndValidateOptions,
): { retries: number; tier: AiModelTier | undefined } {
  if (typeof retriesOrOptions === "number") {
    return { retries: retriesOrOptions, tier: undefined };
  }
  return {
    retries: retriesOrOptions?.retries ?? 3,
    tier: retriesOrOptions?.tier,
  };
}

export async function callAndValidate<T>(
  schema: z.ZodType<T>,
  prompt: string,
  system: string,
  maxTokens = 500,
  retriesOrOptions?: number | CallAndValidateOptions,
): Promise<T | null> {
  const { retries, tier } = normalizeValidateOptions(retriesOrOptions);
  for (let attempt = 0; attempt < retries; attempt++) {
    const raw = await callAI(prompt, system, maxTokens, {
      jsonMode: true,
      tier,
    });
    const validated = raw ? tryParseValidated(schema, raw, attempt) : null;
    if (validated !== null) return validated;

    if (attempt < retries - 1) {
      await sleep(RETRY_DELAY_MS);
    }
  }
  return null;
}
