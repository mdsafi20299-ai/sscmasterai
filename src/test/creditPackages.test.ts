import { describe, expect, it } from "vitest";
import { CREDIT_PACKAGES } from "@/lib/creditPackages";

describe("owner specified credit package exchange", () => {
  it.each([[10,100],[20,200],[50,500],[100,1000],[120,1200],[150,1500],[200,2000]])("%i credits cost %i coins", (credits, coins) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.coins).toBe(coins);
  });
  it.each([[100,20],[120,25],[150,30],[200,35]])("%i credits cost %i taka", (credits, taka) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.money).toBe(taka);
  });
  it.each([10,20,50])("%i credits are coin-only", (credits) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.money).toBeNull();
  });
});