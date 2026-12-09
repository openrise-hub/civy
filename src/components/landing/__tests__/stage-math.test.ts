import { describe, expect, it } from "vitest";
import { computeStageFrame } from "../stage-math";

describe("Landing parallax stage math", () => {
  it("hides top chrome and culls offscreen scenes at p=0", () => {
    const frame = computeStageFrame(0, 0, 0, false);
    expect(frame.showChrome).toBe(false);
    expect(frame.coverTitle.visible).toBe(true);
    expect(frame.coverTitle.opacity).toBe(1);
    expect(frame.scenes[0].visible).toBe(true);
    expect(frame.scenes[1].visible).toBe(false);
    expect(frame.scenes[2].visible).toBe(false);
    expect(frame.scenes[3].visible).toBe(false);
    expect(frame.scenes[4].visible).toBe(false);
    expect(frame.beats[0].interactive).toBe(true);
  });

  it("reveals corner chrome once scrolling starts and avoids pre-wipe boundary flashes", () => {
    const scrolled = computeStageFrame(0.06, 0, 0, false);
    expect(scrolled.showChrome).toBe(true);

    const beforePier1 = computeStageFrame(0.179, 0, 0, false);
    expect(beforePier1.scenes[1].visible).toBe(false);
    expect(beforePier1.wipes.pierVisible).toBe(false);

    const startPier1 = computeStageFrame(0.18, 0, 0, false);
    expect(startPier1.wipes.pierVisible).toBe(true);
    expect(startPier1.scenes[1].visible).toBe(true);
    expect(startPier1.scenes[1].clipPath).toBe("inset(0 0 0 100.00%)");

    const beforeSlab = computeStageFrame(0.379, 0, 0, false);
    expect(beforeSlab.scenes[2].visible).toBe(false);
    expect(beforeSlab.wipes.slabVisible).toBe(false);

    const startSlab = computeStageFrame(0.38, 0, 0, false);
    expect(startSlab.wipes.slabVisible).toBe(true);
    expect(startSlab.scenes[2].visible).toBe(true);
    expect(startSlab.scenes[2].clipPath).toBe("inset(100.00% 0 0 0)");
  });

  it("swaps Scene 3 to Scene 4 strictly behind closed symmetrical doors", () => {
    const beforeSwap = computeStageFrame(0.614, 0, 0, false);
    expect(beforeSwap.wipes.doorsVisible).toBe(true);
    expect(beforeSwap.scenes[2].visible).toBe(true);
    expect(beforeSwap.scenes[3].visible).toBe(false);

    const afterSwap = computeStageFrame(0.616, 0, 0, false);
    expect(afterSwap.wipes.doorsVisible).toBe(true);
    expect(afterSwap.scenes[2].visible).toBe(false);
    expect(afterSwap.scenes[3].visible).toBe(true);
  });

  it("reaches interactive finale and disables wipes under reduced motion", () => {
    const finale = computeStageFrame(1, 0, 0, false);
    expect(finale.scenes[4].visible).toBe(true);
    expect(finale.scenes[3].visible).toBe(false);
    expect(finale.beats[4].interactive).toBe(true);
    expect(finale.footer.interactive).toBe(true);

    const reduced = computeStageFrame(0.21, 1, -1, true);
    expect(reduced.wipes.pierVisible).toBe(false);
    expect(reduced.wipes.slabVisible).toBe(false);
    expect(reduced.wipes.doorsVisible).toBe(false);
  });
});
