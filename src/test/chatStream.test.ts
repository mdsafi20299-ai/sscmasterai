import { expect, it } from "vitest";
import { chatDelta, chatEvents, gatewayFailure } from "../../supabase/functions/_shared/chat-stream";

it("preserves Bangla split across byte chunks without replaying the stream", async () => {
  const encoded = new TextEncoder().encode('data: {"choices":[{"delta":{"content":"চার"}}]}\n\ndata: [DONE]\n\n');
  const response = new Response(new ReadableStream({ start(controller) { for (const byte of encoded) controller.enqueue(new Uint8Array([byte])); controller.close(); } }));
  let text = "";
  for await (const event of chatEvents(response)) text += chatDelta(event);
  expect(text).toBe("চার");
});

it("reports empty workspace AI credits honestly, not as a rate limit", () => {
  expect(gatewayFailure("PaymentRequiredError")).toMatchObject({ code: "workspace_credits_exhausted", status: 402 });
  expect(gatewayFailure("RateLimitError")).toMatchObject({ code: "rate_limited", status: 429 });
});

it("turns a payment error frame inside the stream into the credits message", async () => {
  const response = new Response('data: {"error":{"code":"payment_required"}}\n\n');
  await expect((async () => { for await (const _ of chatEvents(response)) { /* drain */ } })()).rejects.toMatchObject({ code: "workspace_credits_exhausted" });
});
