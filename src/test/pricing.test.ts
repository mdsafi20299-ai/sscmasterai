import { describe, expect, it } from "vitest";
import { PRICING, YEARLY_SAVING, priceBn, toBn } from "@/lib/pricing";

describe("pricing", () => {
  it("uses the production prices everywhere", () => {
    expect(PRICING.monthly.price).toBe(122);
    expect(PRICING.threeMonth.price).toBe(320);
    expect(PRICING.yearly.price).toBe(1199);
  });

  it("computes the yearly saving", () => {
    expect(YEARLY_SAVING).toBe(122 * 12 - 1199);
  });

  it("renders Bangla digits", () => {
    expect(toBn(1199)).toBe("১১৯৯");
    expect(priceBn("monthly")).toBe("৳১২২");
  });

  it("maps plan durations", () => {
    expect(PRICING.monthly.days).toBe(30);
    expect(PRICING.threeMonth.days).toBe(90);
    expect(PRICING.yearly.days).toBe(365);
  });
});
