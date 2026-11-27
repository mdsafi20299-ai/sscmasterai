import { describe, expect, it } from "vitest";
import { countVisibleCharacters } from "../../supabase/functions/_shared/chat-credit-count.ts";
import { DAILY_FREE_CHARACTER_LIMIT, parseChatCreditStatus } from "@/lib/chatCredits";

describe("SSC Master AI daily character credits", () => {
  it("keeps the free daily limit at 50 visible characters", () => {
    expect(DAILY_FREE_CHARACTER_LIMIT).toBe(50);
  });

  it("counts the exact English examples, including spaces and punctuation", () => {
    expect(countVisibleCharacters("Hello")).toBe(5);
    expect(countVisibleCharacters("How are you?")).toBe(12);
    expect(countVisibleCharacters("a b!")).toBe(4);
  });

  it("counts Bengali graphemes rather than UTF-8 bytes or code points", () => {
    expect(countVisibleCharacters("বাংলা")).toBe(2);
  });

  it("counts a joined family emoji as one user-perceived character", () => {
    expect(countVisibleCharacters("👨‍👩‍👧‍👦")).toBe(1);
  });

  it("does not charge invisible formatting characters", () => {
    expect(countVisibleCharacters("Hi\u200B!")).toBe(3);
  });

  it("parses balances and keeps Premium limits unlimited", () => {
    expect(parseChatCreditStatus({
      premium: true,
      plan_type: "yearly",
      plan_label: "12 MONTH CREDIT",
      limit: null,
      used: 0,
      remaining: null,
      reset_at: null,
    })).toMatchObject({ premium: true, limit: null, remaining: null, plan_label: "12 MONTH CREDIT" });
  });
});