import { AiChatError, type ChatStreamMessage } from "./chat-stream.ts";

/**
 * Backup AI route: the owner's own Google AI Studio (Gemini) key, used only when
 * Lovable AI refuses a request (credits finished, rate limit or outage).
 * Gemini's OpenAI-compatible endpoint returns the same SSE shape `chatEvents` reads.
 */
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
/** Tried in order (lite first: fastest and least often overloaded); a busy or retired model moves on. */
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-flash-latest",
] as const;

/** HTTP statuses where another Gemini model may still answer. */
export function shouldTryNextGeminiModel(status: number): boolean {
  return status === 404 || status === 429 || status === 500 || status === 503;
}

function geminiKey(): string | null {
  const key = Deno.env.get("GEMINI_API_KEY")?.trim();
  return key ? key : null;
}

export function geminiConfigured(): boolean {
  return geminiKey() !== null;
}

async function callGemini(messages: ChatStreamMessage[], stream: boolean, signal?: AbortSignal, extra: Record<string, unknown> = {}): Promise<Response> {
  const key = geminiKey();
  if (!key) throw new AiChatError("provider_not_configured", 503);
  let lastStatus = 502;
  for (const model of GEMINI_FALLBACK_MODELS) {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, stream, ...extra }),
      signal,
    });
    if (response.ok && (!stream || response.body)) {
      console.log("Gemini fallback answered", { model });
      return response;
    }
    lastStatus = response.status;
    await response.body?.cancel();
    console.error("Gemini fallback model failed", { model, status: response.status });
    if (!shouldTryNextGeminiModel(response.status)) break;
  }
  if (lastStatus === 429) throw new AiChatError("rate_limited", 429);
  if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) throw new AiChatError("provider_not_configured", 503);
  throw new AiChatError("ai_unavailable", 502);
}

/** Streaming chat answer from Gemini in OpenAI SSE format. */
export function openGeminiChatStream(messages: ChatStreamMessage[], signal?: AbortSignal): Promise<Response> {
  return callGemini(messages, true, signal);
}

/** One complete Gemini answer as plain text; pass a JSON schema to get strict JSON text back. */
export async function generateGeminiText(
  messages: ChatStreamMessage[],
  signal?: AbortSignal,
  jsonSchema?: { name: string; schema: Record<string, unknown> },
): Promise<string> {
  const extra = jsonSchema ? { response_format: { type: "json_schema", json_schema: jsonSchema } } : {};
  const response = await callGemini(messages, false, signal, extra);
  const data = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
  const content = data.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

/** Speech to text with Gemini (native API, accepts webm/ogg/mp4/wav audio). */
export async function transcribeWithGemini(audio: File, language: "bn" | "en", signal?: AbortSignal): Promise<string> {
  const key = geminiKey();
  if (!key) throw new AiChatError("provider_not_configured", 503);
  const bytes = new Uint8Array(await audio.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const instruction = language === "bn"
    ? "Transcribe this SSC student's speech exactly (Bangla, may mix English words). Return only the spoken words."
    : "Transcribe this SSC student's speech exactly (English, may mix Bangla words). Return only the spoken words.";
  let lastStatus = 502;
  for (const model of GEMINI_FALLBACK_MODELS) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: instruction }, { inline_data: { mime_type: audio.type.split(";")[0] || "audio/webm", data: btoa(binary) } }] }],
      }),
      signal,
    });
    if (response.ok) {
      const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      return (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("").trim();
    }
    lastStatus = response.status;
    await response.body?.cancel();
    console.error("Gemini transcription model failed", { model, status: response.status });
    if (!shouldTryNextGeminiModel(response.status)) break;
  }
  if (lastStatus === 429) throw new AiChatError("rate_limited", 429);
  throw new AiChatError("ai_unavailable", 502);
}
