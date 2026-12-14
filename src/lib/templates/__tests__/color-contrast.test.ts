import { describe, expect, it } from "vitest";
import { isLightHexColor, resolveTagChipSurface } from "../color-contrast";

describe("color-contrast", () => {
  it("detects light text colors used on dark sidebars and dark themes", () => {
    expect(isLightHexColor("#EEF2FF")).toBe(true);
    expect(isLightHexColor("#F8FAFC")).toBe(true);
    expect(isLightHexColor("#E2E8F0")).toBe(true);
    expect(isLightHexColor("#fff")).toBe(true);
  });

  it("detects dark text colors used on light paper surfaces", () => {
    expect(isLightHexColor("#1F2937")).toBe(false);
    expect(isLightHexColor("#0B1215")).toBe(false);
    expect(isLightHexColor("#18181B")).toBe(false);
    expect(isLightHexColor("#0F291E")).toBe(false);
  });

  it("picks translucent dark-surface chip styles for light ink and light gray for dark ink", () => {
    expect(resolveTagChipSurface("#EEF2FF")).toEqual({
      backgroundColor: "#ffffff24",
      borderColor: "#ffffff33",
    });
    expect(resolveTagChipSurface("#1F2937")).toEqual({
      backgroundColor: "#e5e7eb",
    });
  });
});
