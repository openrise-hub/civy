import { afterEach, describe, expect, it, vi } from "vitest";
import { getPrompt, PROMPT_KEYS, renderPrompt } from "../prompts";

describe("AI prompt loader", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns non-empty baseline prompts for every key", () => {
    vi.stubEnv("CIVY_PROMPTS_JSON", "");
    for (const key of PROMPT_KEYS) {
      expect(getPrompt(key).trim().length).toBeGreaterThan(10);
    }
  });

  it("loads overrides from raw CIVY_PROMPTS_JSON", () => {
    vi.stubEnv(
      "CIVY_PROMPTS_JSON",
      JSON.stringify({ atsSystem: "Custom private ATS system prompt" }),
    );
    expect(getPrompt("atsSystem")).toBe("Custom private ATS system prompt");
  });

  it("loads overrides from base64-encoded CIVY_PROMPTS_JSON", () => {
    const encoded = Buffer.from(
      JSON.stringify({ atsSystem: "Base64 private ATS prompt" }),
      "utf8",
    ).toString("base64");
    vi.stubEnv("CIVY_PROMPTS_JSON", encoded);
    expect(getPrompt("atsSystem")).toBe("Base64 private ATS prompt");
  });

  it("prioritizes individual CIVY_PROMPT_* env vars over JSON bundle", () => {
    vi.stubEnv("CIVY_PROMPTS_JSON", JSON.stringify({ atsSystem: "From JSON bundle" }));
    vi.stubEnv("CIVY_PROMPT_ATS_SYSTEM", "From individual env var");
    expect(getPrompt("atsSystem")).toBe("From individual env var");
  });

  it("falls back safely when CIVY_PROMPTS_JSON is malformed", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubEnv("CIVY_PROMPTS_JSON", "{not-valid-json");
    const fallback = getPrompt("atsSystem");
    expect(fallback.length).toBeGreaterThan(10);
    expect(warnSpy).toHaveBeenCalledOnce();
  });

  it("renders placeholders in a single pass without double-substituting values", () => {
    vi.stubEnv(
      "CIVY_PROMPT_IMPROVE_TEXT_USER",
      "Role: {{roleContext}} | Input: {{text}} | Lang: {{lang}}",
    );
    const rendered = renderPrompt("improveTextUser", {
      roleContext: "Engineer",
      text: "Uses {{lang}} templates",
      lang: "Spanish",
    });
    expect(rendered).toBe("Role: Engineer | Input: Uses {{lang}} templates | Lang: Spanish");
  });
});
