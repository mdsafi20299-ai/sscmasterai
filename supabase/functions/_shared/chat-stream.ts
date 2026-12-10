export type ChatStreamMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
};

/** Safe, client-facing AI failure code with its HTTP status; never carries provider text. */
export class AiChatError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

/** Map a Lovable AI Gateway error class name to a safe app failure code. */
export function gatewayFailure(errorName: string): AiChatError {
  if (errorName === "PaymentRequiredError") return new AiChatError("workspace_credits_exhausted", 402);
  if (errorName === "RateLimitError") return new AiChatError("rate_limited", 429);
  if (errorName === "PermissionDeniedError") return new AiChatError("ai_access_denied", 403);
  if (errorName === "ConfigurationError" || errorName === "AuthenticationError") return new AiChatError("provider_not_configured", 503);
  return new AiChatError("ai_unavailable", 502);
}

/** Read a delivered chat-completions SSE stream once; never retry an interrupted generation. */
export async function* chatEvents(response: Response): AsyncGenerator<Record<string, unknown>> {
  const reader = response.body?.getReader();
  if (!reader) throw new AiChatError("incomplete_model_response", 502);
  const decoder = new TextDecoder();
  let buffer = "";
  const parseLine = (line: string): Record<string, unknown> | null => {
    if (!line.startsWith("data:")) return null;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return null;
    const event: unknown = JSON.parse(data);
    if (typeof event !== "object" || event === null || Array.isArray(event)) throw new AiChatError("invalid_provider_response", 502);
    if ("error" in event) {
      const code = (event as { error?: { code?: unknown } }).error?.code;
      throw code === "payment_required" ? new AiChatError("workspace_credits_exhausted", 402) : new AiChatError("ai_unavailable", 502);
    }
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

export function chatDelta(event: Record<string, unknown>): string {
  const choice = Array.isArray(event.choices) ? event.choices[0] : undefined;
  if (typeof choice !== "object" || choice === null) return "";
  const delta = choice.delta;
  if (typeof delta !== "object" || delta === null) return "";
  if (typeof delta.refusal === "string") return delta.refusal;
  return typeof delta.content === "string" ? delta.content : "";
}
