import { describe, expect, it } from "vitest";
import { CREDITS_PER_MESSAGE, DAILY_FREE_CREDIT_LIMIT, DAILY_FREE_MESSAGE_LIMIT, ensureVoiceSessionRequestId, VOICE_CREDITS_PER_SESSION, parseChatCreditStatus, availableChatCredits } from "@/lib/chatCredits";

describe("SSC Master AI daily message credits", () => {
  it("keeps purchased credits separate from daily free credits", () => {
    expect(parseChatCreditStatus({ premium: false, plan_label: "FREE PLAN", used: 100, remaining: 0, purchased_remaining: 10 })).toMatchObject({ remaining: 0, purchased_remaining: 10 });
  });
  it("charges exactly 5 credits per chat message while preserving the 10-message and 100-credit daily limits", () => {
    expect(DAILY_FREE_MESSAGE_LIMIT).toBe(10);
    expect(CREDITS_PER_MESSAGE).toBe(5);
    expect(DAILY_FREE_CREDIT_LIMIT).toBe(100);
    expect(DAILY_FREE_MESSAGE_LIMIT * CREDITS_PER_MESSAGE).toBe(50);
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

  it("charges one 10-credit voice session by default and reads configured session pricing", () => {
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

    expect(VOICE_CREDITS_PER_SESSION).toBe(10);
    expect(parseChatCreditStatus(base)?.voice_credits_per_session).toBe(10);
    expect(parseChatCreditStatus({ ...base, voice_credits_per_session: 25 })?.voice_credits_per_session).toBe(25);
    expect(parseChatCreditStatus({ ...base, voice_billing_enabled: false })?.voice_billing_enabled).toBe(false);
  });

  it("reuses the same session request ID after a retry to prevent duplicate session charges", () => {
    let createdIds = 0;
    const createId = () => { createdIds += 1; return "session-request-id"; };
    const firstAttempt = ensureVoiceSessionRequestId(null, createId);
    const retry = ensureVoiceSessionRequestId(firstAttempt, createId);
    expect(retry).toBe(firstAttempt);
    expect(createdIds).toBe(1);
  });
});
describe("availableChatCredits", () => {
  const base = parseChatCreditStatus({ premium: false, plan_label: "Free", used: 30, remaining: 70, purchased_remaining: 40 })!;
  it("adds today's free credits and purchased credits", () => {
    expect(availableChatCredits(base)).toBe(110);
  });
  it("never shows a negative balance", () => {
    expect(availableChatCredits({ ...base, remaining: -5, purchased_remaining: 0 })).toBe(0);
  });
  it("reports no daily limit for Premium", () => {
    expect(availableChatCredits({ ...base, remaining: null })).toBeNull();
  });
});
