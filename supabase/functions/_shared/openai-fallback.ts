import { AiChatError, type ChatStreamMessage } from "./chat-stream.ts";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OPENAI_MODEL = "gpt-6.3-astra";

function openAiKey(): string | null {
  const key = Deno.env.get("OPENAI_API_KEY")?.trim();
  return key || null;
}

export function openAiConfigured(): boolean {
  return openAiKey() !== null;
}

/** OpenAI's server-side key is never sent to the browser. The returned SSE matches chatEvents(). */
export async function openOpenAiChatStream(messages: ChatStreamMessage[], signal?: AbortSignal): Promise<Response> {
  const key = openAiKey();
  if (!key) throw new AiChatError("provider_not_configured", 503);

  let response: Response;
  try {
    response = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_CHAT_MODEL")?.trim() || DEFAULT_OPENAI_MODEL,
        messages,
        stream: true,
        store: false,
      }),
      signal,
    });
  } catch {
    throw new AiChatError("ai_unavailable", 502);
  }

  if (response.ok && response.body) return response;

  let providerCode = "";
  try {
    const payload = await response.clone().json() as { error?: { code?: unknown; type?: unknown } };
    providerCode = typeof payload.error?.code === "string"
      ? payload.error.code
      : typeof payload.error?.type === "string" ? payload.error.type : "";
  } catch {
    // Keep the provider response private; classify using the HTTP status below.
  }
  await response.body?.cancel();

  if (response.status === 401 || response.status === 403) throw new AiChatError("provider_not_configured", 503);
  if (response.status === 402 || providerCode === "insufficient_quota") throw new AiChatError("provider_quota_exhausted", 402);
  if (response.status === 429) throw new AiChatError("rate_limited", 429);
  throw new AiChatError("ai_unavailable", 502);
}
