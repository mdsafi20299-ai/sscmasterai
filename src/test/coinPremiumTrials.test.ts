import { describe, expect, it } from "vitest";
import { COIN_PREMIUM_TRIALS, getCoinPremiumTrialPackage } from "@/lib/coinPremiumTrials";
import { signedCoinTransactionAmount } from "@/lib/coins";

describe("coin Premium trial packages", () => {
  it("shows 100 coins spent on 10 credits as a debit", () => {
    expect(signedCoinTransactionAmount({ amount: 100, transaction_type: "credit_purchase" })).toBe(-100);
  });
  it("redeems 500 coins for 30 minutes", () => {
    expect(getCoinPremiumTrialPackage(500)).toMatchObject({ coins: 500, durationMinutes: 30 });
  });

  it("redeems 1,000 coins for 60 minutes", () => {
    expect(getCoinPremiumTrialPackage(1000)).toMatchObject({ coins: 1000, durationMinutes: 60 });
  });

  it("rejects all unlisted coin amounts", () => {
    expect(getCoinPremiumTrialPackage(499)).toBeNull();
    expect(getCoinPremiumTrialPackage(1500)).toBeNull();
    expect(COIN_PREMIUM_TRIALS).toHaveLength(2);
  });

  it("shows a 500-coin Premium trial redemption as a 500-coin debit", () => {
    expect(signedCoinTransactionAmount({ amount: 500, transaction_type: "premium_trial" })).toBe(-500);
  });
});