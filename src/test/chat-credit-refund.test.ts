import { describe, expect, it } from "vitest";
import { shouldRefundChatMessageCharge } from "../../supabase/functions/_shared/chat-credit-refund.ts";

describe("failed AI chat credit handling", () => {
  it("refunds a chat charge when no answer reaches the user", () => {
    expect(shouldRefundChatMessageCharge(false)).toBe(true);
  });

  it("keeps the existing charge when a complete answer was delivered", () => {
    expect(shouldRefundChatMessageCharge(true)).toBe(false);
  });
});