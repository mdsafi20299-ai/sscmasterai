import { describe, expect, it } from "vitest";
import { MAX_COIN_GRANT, parseCoinGrantAmount } from "@/lib/coinAmount";

describe("Admin coin grant amount validation", () => {
  it("accepts whole coin amounts from 1 through 1,000,000", () => {
    expect(parseCoinGrantAmount("1")).toBe(1);
    expect(parseCoinGrantAmount(String(MAX_COIN_GRANT))).toBe(1_000_000);
  });

  it("rejects zero, fractions, blank input, and amounts above the limit", () => {
    expect(parseCoinGrantAmount("0")).toBeNull();
    expect(parseCoinGrantAmount("1.5")).toBeNull();
    expect(parseCoinGrantAmount("")).toBeNull();
    expect(parseCoinGrantAmount("1000001")).toBeNull();
  });
});