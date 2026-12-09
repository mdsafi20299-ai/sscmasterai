import { shouldRefundChatMessageCharge } from "../_shared/chat-credit-refund.ts";

Deno.test("failed chat requests without a user-visible answer are refundable", () => {
  if (!shouldRefundChatMessageCharge(false)) throw new Error("Unanswered chat must be refunded");
});

Deno.test("completed chat answers are not refundable", () => {
  if (shouldRefundChatMessageCharge(true)) throw new Error("A delivered answer must retain its charge");
});