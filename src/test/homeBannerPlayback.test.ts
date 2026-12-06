import { describe, expect, it } from "vitest";
import { nextHomeBannerIndex } from "@/lib/homeBannerPlayback";

describe("continuous Home banners", () => {
  it("plays all 15 banners in order and restarts without stopping", () => {
    let index = 0;
    const seen = [index];
    for (let step = 0; step < 15; step++) {
      index = nextHomeBannerIndex(index, 15);
      seen.push(index);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0]);
  });
});