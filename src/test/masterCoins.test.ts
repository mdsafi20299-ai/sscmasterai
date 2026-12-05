import { describe, expect, it } from "vitest";
import { parseMasterCoinSummary, signedMasterCoinAmount } from "@/lib/masterCoins";
import type { Json } from "@/integrations/supabase/types";

describe("Master Coin dashboard", () => {
  it("shows purchases as spending and keeps refunds positive", () => {
    expect(signedMasterCoinAmount({ amount: 500, transaction_type: "premium_trial" })).toBe(-500);
    expect(signedMasterCoinAmount({ amount: 1000, transaction_type: "premium_trial" })).toBe(-1000);
    expect(signedMasterCoinAmount({ amount: 75, transaction_type: "master_coin_redemption" })).toBe(-75);
    expect(signedMasterCoinAmount({ amount: 75, transaction_type: "master_coin_refund" })).toBe(75);
    expect(signedMasterCoinAmount({ amount: 100, transaction_type: "credit_purchase" })).toBe(-100);
  });

  it("parses the server summary and treats missing fields as empty totals", () => {
    const parsed = parseMasterCoinSummary({ balance: 245, earned: 300, spent: 55, pending_rewards: 1, recent_transactions: [], reward_claims: [], redemptions: [] } as Json);
    expect(parsed).toMatchObject({ balance: 245, earned: 300, spent: 55, pendingRewards: 1, transactions: [] });
    expect(parseMasterCoinSummary(null as Json).balance).toBe(0);
  });
});