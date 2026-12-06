export const OPENAI_KEY_SLOTS = Array.from({ length: 15 }, (_, index) => index === 0 ? "OPENAI_API_KEY" : `OPENAI_API_KEY_${index + 1}`);

/** Only retry explicit pre-execution credential/quota failures, never ambiguous failures. */
export async function fetchOpenAIWithFallback(
  path: "/chat/completions" | "/audio/speech",
  payload: unknown,
  readSecret: (name: string) => string | undefined,
  signal?: AbortSignal,
  send: typeof fetch = fetch,
): Promise<Response | undefined> {
  let last: Response | undefined;
  const used = new Set<string>();
  for (const slot of OPENAI_KEY_SLOTS) {
    const key = readSecret(slot);
    if (!key || used.has(key)) continue;
    used.add(key);
    const response = await send(`https://api.openai.com/v1${path}`, {
      method: "POST", signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) return response;
    if (response.status === 401) { await response.body?.cancel(); last = new Response(null, { status: 401 }); continue; }
    if (response.status === 429) {
      const body = await response.clone().json().catch(() => null);
      if (body?.error?.code === "insufficient_quota") {
        await response.body?.cancel(); last = new Response(null, { status: 429 }); continue;
      }
    }
    return response;
  }
  return last;
}