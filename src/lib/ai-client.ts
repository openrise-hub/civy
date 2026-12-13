import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetchTimeout";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openrouter/free";
const AI_TIMEOUT_MS = 25_000;
export const RETRY_DELAY_MS = 2_000;

function getOpenRouterModel(): string {
  const configured = process.env.OPENROUTER_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_MODEL;
}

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

export async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function extractAiContent(payload: unknown): string | null {
  const parsed = openRouterResponseSchema.safeParse(payload);
  if (!parsed.success) return null;
  const content = parsed.data.choices?.[0]?.message?.content;
  return content && content.trim().length > 0 ? content : null;
}

export async function callAI(
  prompt: string,
  system?: string,
  maxTokens = 500,
): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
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

    return extractAiContent(await res.json());
  } catch (error) {
    console.error("OpenRouter request error:", error);
    return null;
  }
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
    const raw = await callAI(prompt, system, maxTokens);
    const validated = raw ? tryParseValidated(schema, raw, attempt) : null;
    if (validated !== null) return validated;

    if (attempt < retries - 1) {
      await sleep(RETRY_DELAY_MS);
    }
  }
  return null;
}
