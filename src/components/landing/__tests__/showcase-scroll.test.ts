import { describe, expect, it } from "vitest";
import { computeShowcaseScrollMotion } from "../showcase-scroll";

describe("computeShowcaseScrollMotion", () => {
  it("starts tilted with 24% caliper sweep when entering from below", () => {
    const motion = computeShowcaseScrollMotion(880, 620, 900);
    expect(motion.entryEased).toBe(0);
    expect(motion.tableTransform).not.toBe("none");
    expect(motion.leftRailTransform).toContain("-14.00px");
    expect(motion.rightRailTransform).toContain("14.00px");
    expect(motion.ticksScale).toBeCloseTo(1.035, 3);
    expect(motion.caliperPercent).toBe(24);
  });

  it("sweeps caliper to peak near center viewport crossing", () => {
    const motion = computeShowcaseScrollMotion(180, 620, 900);
    expect(motion.entryEased).toBe(1);
    expect(motion.tableTransform).toBe("none");
    expect(motion.caliperPercent).toBeGreaterThanOrEqual(70);
    expect(motion.caliperPercent).toBeLessThanOrEqual(76);
  });

  it("settles flat with registration ticks aligned and caliper at 50%", () => {
    const motion = computeShowcaseScrollMotion(-120, 620, 900);
    expect(motion.entryEased).toBe(1);
    expect(motion.tableTransform).toBe("none");
    expect(motion.leftRailTransform).toBe("none");
    expect(motion.rightRailTransform).toBe("none");
    expect(motion.ticksScale).toBe(1);
    expect(motion.ticksOpacity).toBe(1);
    expect(motion.caliperPercent).toBe(50);
  });
});
