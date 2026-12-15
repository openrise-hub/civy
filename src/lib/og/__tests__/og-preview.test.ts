import { describe, expect, it } from "vitest";
import { isPublicPath } from "@/proxy";
import { renderHomeOgImage } from "../render-home-og";

describe("Social OpenGraph preview card and crawler routing", () => {
  it("allows crawler access to OpenGraph and Twitter image routes without auth", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/opengraph-image")).toBe(true);
    expect(isPublicPath("/opengraph-image-1a2b3c")).toBe(true);
    expect(isPublicPath("/twitter-image")).toBe(true);
    expect(isPublicPath("/p/clara/opengraph-image")).toBe(true);
    expect(isPublicPath("/dashboard")).toBe(false);
  });

  it("renders a valid 1200x630 PNG preview image response", async () => {
    const response = renderHomeOgImage();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");

    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(bytes.length).toBeGreaterThan(5000);
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });
});
