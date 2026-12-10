import { describe, expect, it } from "vitest";
import { orbStretch } from "@/lib/cloudOrbMotion";
import { nextMouthOpening } from "@/lib/assistantFace";

describe("voice ball drag stretch", () => {
  it("stays round for tiny movements", () => {
    expect(orbStretch(2, 1, 200).scale).toBe(1);
  });
  it("stretches toward the pull direction", () => {
    const right = orbStretch(100, 0, 200);
    expect(right.scale).toBeGreaterThan(1);
    expect(right.angle).toBe(0);
    expect(orbStretch(0, -100, 200).angle).toBeCloseTo(-Math.PI / 2);
  });
  it("never stretches more than 30%", () => {
    expect(orbStretch(5000, 5000, 200).scale).toBeCloseTo(1.3);
  });
});

describe("bubble talking mouth", () => {
  it("opens toward the speech level and closes when the voice stops", () => {
    let open = 0;
    open = nextMouthOpening(open, 1);
    expect(open).toBeGreaterThan(0.5);
    for (let i = 0; i < 40; i++) open = nextMouthOpening(open, 0);
    expect(open).toBeLessThan(0.01);
  });
});
