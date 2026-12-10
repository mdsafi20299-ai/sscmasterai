import { expect, it, vi } from "vitest";
import { openOwnChatStream, ownChatEvents, ownChatDelta } from "../../supabase/functions/_shared/own-openai-chat";

it("uses the owner's first key and requested model, not workspace AI", async () => {
  const send = vi.fn().mockResolvedValue(new Response("data: [DONE]\n\n"));
  await openOwnChatStream("gpt-4.1", [{ role: "user", content: "2+2" }], (name) => name === "OPENAI_API_KEY" ? "test-key" : undefined, undefined, send);
  expect(send).toHaveBeenCalledWith("https://api.openai.com/v1/chat/completions", expect.objectContaining({
    headers: { Authorization: "Bearer test-key", "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4.1", messages: [{ role: "user", content: "2+2" }], stream: true }),
  }));
});
it("reports exhaustion after trying all fifteen own-provider keys", async () => {
  const send = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ error: { code: "insufficient_quota" } }), { status: 429 })));
  await expect(openOwnChatStream("gpt-4.1", [], (name) => name, undefined, send)).rejects.toMatchObject({ code: "provider_quota_exhausted" });
  expect(send).toHaveBeenCalledTimes(15);
});
it("does not replay a delivered stream and preserves Bangla split across byte chunks", async () => {
  const encoded = new TextEncoder().encode('data: {"choices":[{"delta":{"content":"চার"}}]}\n\ndata: [DONE]\n\n');
  const response = new Response(new ReadableStream({ start(controller) { for (const byte of encoded) controller.enqueue(new Uint8Array([byte])); controller.close(); } }));
  let text = "";
  for await (const event of ownChatEvents(response)) text += ownChatDelta(event);
  expect(text).toBe("চার");
});it("moves to the next key when OpenAI reports an empty credit balance", async () => {
  const send = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: { type: "insufficient_quota", code: "credit_balance_exhausted" } }), { status: 429 }))
    .mockResolvedValueOnce(new Response("data: [DONE]\n\n"));
  const keys: Record<string, string> = { OPENAI_API_KEY: "a", OPENAI_API_KEY_2: "b" };
  await openOwnChatStream("gpt-4.1", [], (name) => keys[name], undefined, send);
  expect(send).toHaveBeenCalledTimes(2);
});
it("reports empty balances on every key as quota exhaustion, not a rate limit", async () => {
  const send = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ error: { type: "insufficient_quota", code: "credit_balance_exhausted" } }), { status: 429 })));
  await expect(openOwnChatStream("gpt-4.1", [], (name) => name, undefined, send)).rejects.toMatchObject({ code: "provider_quota_exhausted" });
  expect(send).toHaveBeenCalledTimes(15);
});
