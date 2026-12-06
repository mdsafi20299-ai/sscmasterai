import { expect, it, vi } from "vitest";
import { fetchOpenAIWithFallback, OPENAI_KEY_SLOTS } from "../../supabase/functions/_shared/openai-key-pool";

const read = (name: string) => OPENAI_KEY_SLOTS.includes(name) ? `test-value-${OPENAI_KEY_SLOTS.indexOf(name)}` : undefined;
it("provides exactly fifteen configured slots", () => {
  expect(OPENAI_KEY_SLOTS).toHaveLength(15);
  expect(OPENAI_KEY_SLOTS[14]).toBe("OPENAI_API_KEY_15");
});
it("moves to the next slot only when quota is explicitly exhausted", async () => {
  const send = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "insufficient_quota" } }), { status: 429 })).mockResolvedValueOnce(new Response("ok"));
  const response = await fetchOpenAIWithFallback("/chat/completions", {}, read, undefined, send);
  expect(response?.ok).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
});
it.each([403, 429, 500])("does not replay a denial, ordinary rate limit or ambiguous failure (%s)", async (status) => {
  const send = vi.fn().mockResolvedValue(new Response("{}", { status }));
  expect((await fetchOpenAIWithFallback("/chat/completions", {}, read, undefined, send))?.status).toBe(status);
  expect(send).toHaveBeenCalledTimes(1);
});
it("does not replay network failures", async () => {
  const send = vi.fn().mockRejectedValue(new Error("network_failure"));
  await expect(fetchOpenAIWithFallback("/chat/completions", {}, read, undefined, send)).rejects.toThrow("network_failure");
  expect(send).toHaveBeenCalledTimes(1);
});