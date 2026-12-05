import { describe, expect, it } from "vitest";
import { CREDIT_PACKAGES, withCoinPrices } from "@/lib/creditPackages";

describe("owner specified credit package exchange", () => {
  it.each([[10,100],[20,200],[30,300],[40,400],[50,500],[100,1000],[120,1200],[150,1500],[200,2000]])("%i credits cost %i coins by default", (credits, coins) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.coins).toBe(coins);
  });
  it.each([[100,20],[120,25],[150,30],[200,35]])("%i credits cost %i taka", (credits, taka) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.money).toBe(taka);
  });
  it.each([10,20,30,40,50])("%i credits are coin-only", (credits) => {
    expect(CREDIT_PACKAGES.find((item) => item.credits === credits)?.money).toBeNull();
  });
  it("uses the Admin-set coin price and keeps defaults for missing or invalid prices", () => {
    const packages = withCoinPrices([{ credits: 30, coins: 250 }, { credits: 40, coins: 0 }]);
    expect(packages.find((item) => item.credits === 30)?.coins).toBe(250);
    expect(packages.find((item) => item.credits === 40)?.coins).toBe(400);
  });
});
