import { beforeEach, describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";
import { getSafeHref, isSafeUrlOrEmpty } from "@/lib/url-safety";
import { formatDateRange, validateDateRange } from "@/lib/resume-helpers";
import { getContrastRatio, hexToRgb } from "@/lib/color-utils";
import { checkRateLimit, resetRateLimits } from "@/lib/api/rate-limit";
import { resolveTemplateConfig } from "@/lib/templates/resolver";

describe("Core helper utilities & security guards", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("sanitizes redirect paths to prevent open redirects", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/editor/123?tab=preview")).toBe("/editor/123?tab=preview");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example/path")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath(null, "/login")).toBe("/login");
  });

  it("allows only safe URL protocols in getSafeHref and isSafeUrlOrEmpty", () => {
    expect(getSafeHref("https://civy.app")).toBe("https://civy.app/");
    expect(getSafeHref("mailto:hi@civy.app")).toBe("mailto:hi@civy.app");
    expect(getSafeHref("example.com")).toBe("https://example.com/");
    expect(getSafeHref("javascript:alert(1)")).toBeNull();
    expect(getSafeHref("data:text/html,<script>")).toBeNull();
    expect(isSafeUrlOrEmpty("")).toBe(true);
    expect(isSafeUrlOrEmpty("javascript:void(0)")).toBe(false);
  });

  it("formats and validates resume date ranges", () => {
    const t = (key: string) => (key === "present" ? "Present" : key);
    expect(formatDateRange({ startDate: "2022-03", endDate: "2024-11" }, t)).toBe("Mar 2022 - Nov 2024");
    expect(formatDateRange({ startDate: "2023-01-05", endDate: undefined }, t)).toBe("Jan 5, 2023 - Present");
    expect(validateDateRange("2022-01", "2023-01")).toBeNull();
    expect(validateDateRange("2023-05", "2022-01")).toBe("End date must be after start date");
    expect(validateDateRange("1920-01", undefined)).toBe("Date must be 1935 or later");
  });

  it("computes RGB values and WCAG contrast ratios", () => {
    expect(hexToRgb("#fff")).toEqual([255, 255, 255]);
    expect(hexToRgb("#000000")).toEqual([0, 0, 0]);
    expect(hexToRgb("invalid")).toBeNull();
    expect(getContrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 1);
    expect(getContrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 1);
  });

  it("enforces sliding-window rate limits per key", () => {
    const cfg = { maxRequests: 2, windowMs: 1000 };
    expect(checkRateLimit("user-1", cfg, 1000).allowed).toBe(true);
    expect(checkRateLimit("user-1", cfg, 1100).allowed).toBe(true);
    const blocked = checkRateLimit("user-1", cfg, 1200);
    expect(blocked.allowed).toBe(false);
    expect(checkRateLimit("user-2", cfg, 1200).allowed).toBe(true);
    expect(checkRateLimit("user-1", cfg, 2100).allowed).toBe(true);
  });

  it("resolves template configs safely and rejects unknown template names", () => {
    expect(() => resolveTemplateConfig("nonexistent-template")).toThrow("not found in registry");

    const base = resolveTemplateConfig("modern");
    expect(base.page.size).toBe("a4");

    const custom = resolveTemplateConfig("modern", {
      colors: { ...base.colors, name: "#112233" },
    });
    expect(custom.colors.name).toBe("#112233");
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
});
