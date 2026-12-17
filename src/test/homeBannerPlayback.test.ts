import { describe, expect, it } from "vitest";
import { nextHomeBannerIndex, orderHomeSlides } from "@/lib/homeBannerPlayback";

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
describe("Home banner order", () => {
  it("shows the new feature banners first, then every active Admin promotion", () => {
    expect(orderHomeSlides(["voice", "lab"], ["promo-1", "promo-2"])).toEqual(["voice", "lab", "promo-1", "promo-2"]);
    expect(orderHomeSlides(["voice"], [])).toEqual(["voice"]);
  });
});
