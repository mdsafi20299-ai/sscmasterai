import { describe, expect, it } from "vitest";
import { CREDITS_PER_MESSAGE, DAILY_FREE_CREDIT_LIMIT, DAILY_FREE_MESSAGE_LIMIT, parseChatCreditStatus } from "@/lib/chatCredits";

describe("SSC Master AI daily message credits", () => {
  it("allows 10 free messages at 10 credits each, totaling 100 credits daily", () => {
    expect(DAILY_FREE_MESSAGE_LIMIT).toBe(10);
    expect(CREDITS_PER_MESSAGE).toBe(10);
    expect(DAILY_FREE_CREDIT_LIMIT).toBe(100);
    expect(DAILY_FREE_MESSAGE_LIMIT * CREDITS_PER_MESSAGE).toBe(DAILY_FREE_CREDIT_LIMIT);
  });

  it("parses balances and keeps Premium limits unlimited", () => {
    expect(parseChatCreditStatus({
      premium: true,
      plan_type: "yearly",
      plan_label: "12 MONTH CREDIT",
      limit: null,
      used: 0,
      remaining: null,
      message_limit: null,
      messages_remaining: null,
      reset_at: null,
    })).toMatchObject({ premium: true, limit: null, remaining: null, plan_label: "12 MONTH CREDIT" });
  });

  it("keeps the existing 10-credit rate as the default voice rate and reads an Admin-set rate", () => {
    const base = {
      premium: false,
      plan_label: "FREE PLAN",
      used: 0,
      limit: 100,
      remaining: 100,
      messages_used: 0,
      message_limit: 10,
      messages_remaining: 10,
    };

    expect(parseChatCreditStatus(base)?.voice_credits_per_message).toBe(10);
    expect(parseChatCreditStatus({ ...base, voice_credits_per_message: 25 })?.voice_credits_per_message).toBe(25);
  });
});