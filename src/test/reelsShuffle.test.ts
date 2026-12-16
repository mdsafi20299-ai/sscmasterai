import { describe, expect, it } from "vitest";
import { shuffleReelsCycle } from "@/lib/reelsRules";

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

describe("Reels repeat order after every Reel was seen", () => {
  it("reuses every Reel exactly once without duplicates", () => {
    const ids = ["a", "b", "c", "d", "e"];
    expect([...shuffleReelsCycle(ids, "e", seeded(7))].sort()).toEqual(ids);
  });

  it("never starts the next pass with the Reel just watched", () => {
    for (let seed = 1; seed < 40; seed += 1) expect(shuffleReelsCycle(["a", "b", "c"], "a", seeded(seed))[0]).not.toBe("a");
  });

  it("does not replay in the same serial order", () => {
    const ids = ["a", "b", "c", "d"];
    expect(shuffleReelsCycle(ids, null, () => 0.999)).not.toEqual(ids);
  });
});
