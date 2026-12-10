import { fetchOpenAIWithFallback, isOpenAIQuotaError } from "./openai-key-pool.ts";

export type OwnChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
};

export class OwnOpenAIError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

export async function openOwnChatStream(
  model: string,
  messages: OwnChatMessage[],
  readSecret: (name: string) => string | undefined,
  signal?: AbortSignal,
  send: typeof fetch = fetch,
): Promise<Response> {
  const response = await fetchOpenAIWithFallback("/chat/completions", { model, messages, stream: true }, readSecret, signal, send);
  if (!response) throw new OwnOpenAIError("provider_not_configured", 503);
  if (!response.ok) {
    if (response.status === 401) throw new OwnOpenAIError("provider_credentials_exhausted", 503);
    if (response.status === 429) {
      const body = await response.json().catch(() => null);
      throw new OwnOpenAIError(body === null || isOpenAIQuotaError(body) ? "provider_quota_exhausted" : "rate_limited", 429);
    }
    throw new OwnOpenAIError(response.status === 403 ? "ai_access_denied" : "ai_unavailable", response.status === 403 ? 403 : 502);
  }
  if (!response.body) throw new OwnOpenAIError("incomplete_model_response", 502);
  return response;
}

/** Read delivered provider streams once; never retry an interrupted generation. */
export async function* ownChatEvents(response: Response): AsyncGenerator<Record<string, unknown>> {
  const reader = response.body?.getReader();
  if (!reader) throw new OwnOpenAIError("incomplete_model_response", 502);
  const decoder = new TextDecoder();
  let buffer = "";
  const parseLine = (line: string): Record<string, unknown> | null => {
    if (!line.startsWith("data:")) return null;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return null;
    const event: unknown = JSON.parse(data);
    if (typeof event !== "object" || event === null || Array.isArray(event)) throw new OwnOpenAIError("invalid_provider_response", 502);
    if ("error" in event) throw new OwnOpenAIError("ai_unavailable", 502);
    return event as Record<string, unknown>;
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let boundary: number;
      while ((boundary = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, boundary).trim();
        buffer = buffer.slice(boundary + 1);
        const event = parseLine(line);
        if (event) yield event;
      }
      if (done) break;
    }
    if (buffer.trim()) {
      const event = parseLine(buffer.trim());
      if (event) yield event;
    }
  } finally { reader.releaseLock(); }
}

export function ownChatDelta(event: Record<string, unknown>): string {
  const choice = Array.isArray(event.choices) ? event.choices[0] : undefined;
  if (typeof choice !== "object" || choice === null) return "";
  const delta = choice.delta;
  if (typeof delta !== "object" || delta === null) return "";
  if (typeof delta.refusal === "string") return delta.refusal;
  return typeof delta.content === "string" ? delta.content : "";
}