import { GatewayError, streamChatCompletion } from "npm:@lovable.dev/ai-gateway";
import type {} from "./ai-gateway/models.d.ts";
import type { AI_MODEL_POLICY } from "./ai-model-policy.ts";
import { AiChatError, gatewayFailure, type ChatStreamMessage } from "./chat-stream.ts";
import { geminiConfigured, openGeminiChatStream } from "./gemini-fallback.ts";
import { openAiConfigured, openOpenAiChatStream } from "./openai-fallback.ts";
import { gatewayOnCooldown, noteGatewayOutOfCredits } from "./fast-route.ts";

export type GatewayChatModel = typeof AI_MODEL_POLICY[number]["engineId"];

/** Start one Lovable AI Gateway stream, with owner-configured Gemini/OpenAI backups when workspace credits are unavailable. */
async function openConfiguredFallback(messages: ChatStreamMessage[], signal?: AbortSignal): Promise<Response> {
  let geminiError: unknown;
  if (geminiConfigured()) {
    try {
      return await openGeminiChatStream(messages, signal);
    } catch (error) {
      geminiError = error;
      if (!openAiConfigured()) throw error;
    }
  }
  if (openAiConfigured()) return openOpenAiChatStream(messages, signal);
  if (geminiError) throw geminiError;
  throw new AiChatError("provider_not_configured", 503);
}

/** Start one Lovable AI Gateway chat stream (SDK reads LOVABLE_API_KEY); falls back to configured owner API keys. */
export async function openGatewayChatStream(
  model: GatewayChatModel,
  messages: ChatStreamMessage[],
  signal?: AbortSignal,
  runId?: string,
): Promise<Response> {
  // Lovable AI just said its credits are finished: answer from the backup at once instead of asking again.
  const backupReady = geminiConfigured() || openAiConfigured();
  if (gatewayOnCooldown(backupReady)) return openConfiguredFallback(messages, signal);
  try {
    const gatewayMessages = messages.map((message) => {
      if (message.role === "user") return { role: "user" as const, content: message.content };
      const content = typeof message.content === "string"
        ? message.content
        : message.content.flatMap((part) => part.type === "text" ? [part.text] : []).join("\n");
      return message.role === "system" ? { role: "system" as const, content } : { role: "assistant" as const, content };
    });
    const options = { signal, runId };
    // One call per literal model so each request is checked against that model's own contract.
    const stream = await (model === "openai/gpt-5.6-terra" ? streamChatCompletion({ model, messages: gatewayMessages }, options)
      : model === "openai/gpt-5.6-sol" ? streamChatCompletion({ model, messages: gatewayMessages }, options)
      : model === "openai/gpt-5.5" ? streamChatCompletion({ model, messages: gatewayMessages }, options)
      : streamChatCompletion({ model, messages: gatewayMessages }, options));
    const response = stream.toResponse();
    if (!response.body) throw new AiChatError("incomplete_model_response", 502);
    return response;
  } catch (error) {
    if (error instanceof AiChatError) throw error;
    if (error instanceof GatewayError) {
      console.error("AI Gateway chat failure", { code: error.code, status: error.httpStatus, ids: error.ids });
      const failure = gatewayFailure(error.constructor.name);
      // Lovable AI refused before any text was sent: answer from the owner's Gemini key instead.
      if (failure.code === "workspace_credits_exhausted") noteGatewayOutOfCredits();
      if (failure.code !== "ai_access_denied" && backupReady) return openConfiguredFallback(messages, signal);
      throw failure;
    }
    throw new AiChatError("ai_unavailable", 502);
  }
}
