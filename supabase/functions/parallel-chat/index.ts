import { streamChatCompletion } from "npm:@lovable.dev/ai-gateway@0.1.14";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import type {} from "../_shared/ai-gateway.types.ts";
import { addProfileMemoryToRequest, getEnabledProfileMemory } from "../_shared/profile-personalization.ts";
import { NATURAL_RESPONSE_STYLE } from "../_shared/response-style.ts";

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(200_000),
}).strict();

const BodySchema = z.object({
  requestId: z.string().uuid(),
  messages: z.array(MessageSchema).min(1).max(40),
}).strict();

type Message = { role: "system" | "user" | "assistant"; content: string };
type ModelSlot = { id: string; displayName: string; modelId: string };
type AiStream = AsyncIterable<unknown>;

const jsonResponse = (body: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extraHeaders } });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const creditHeaders = (creditStatus: unknown) => ({
  "X-Chat-Credit-Status": encodeURIComponent(JSON.stringify(creditStatus)),
  "Access-Control-Expose-Headers": "X-Chat-Credit-Status",
});

const parseModelSlot = (value: unknown): ModelSlot | null => {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.display_name !== "string" || typeof value.model_id !== "string") return null;
  if (!isSupportedModel(value.model_id)) return null;
  return { id: value.id, displayName: value.display_name, modelId: value.model_id };
};

const isSupportedModel = (modelId: string): boolean => [
  "openai/gpt-6-astra",
  "openai/gpt-6-sol",
  "openai/gpt-6.2-astra",
  "openai/gpt-5.5",
  "google/gemini-3.1-pro-preview",
  "google/gemini-3.6-flash",
  "google/gemini-4-neon",
].includes(modelId);

const startModelStream = async (
  modelId: string,
  messages: Message[],
  signal: AbortSignal,
  runId: string,
): Promise<AiStream> => {
  const options = { signal, runId };
  switch (modelId) {
    case "openai/gpt-6-astra":
      return streamChatCompletion({ model: "openai/gpt-6-astra", messages, reasoning_effort: "low" }, options);
    case "openai/gpt-6-sol":
      return streamChatCompletion({ model: "openai/gpt-6-sol", messages, reasoning_effort: "none" }, options);
    case "openai/gpt-6.2-astra":
      return streamChatCompletion({ model: "openai/gpt-6.2-astra", messages, reasoning_effort: "low" }, options);
    case "openai/gpt-5.5":
      return streamChatCompletion({ model: "openai/gpt-5.5", messages }, options);
    case "google/gemini-3.1-pro-preview":
      return streamChatCompletion({ model: "google/gemini-3.1-pro-preview", messages }, options);
    case "google/gemini-3.6-flash":
      return streamChatCompletion({ model: "google/gemini-3.6-flash", messages }, options);
    case "google/gemini-4-neon":
      return streamChatCompletion({ model: "google/gemini-4-neon", messages }, options);
    default:
      throw new Error("unsupported_model");
  }
};

const extractTextDelta = (value: unknown): string => {
  if (!isRecord(value)) return "";
  const choices = value.choices;
  if (!Array.isArray(choices)) return "";
  const choice = choices[0];
  if (!isRecord(choice) || !isRecord(choice.delta)) return "";
  return typeof choice.delta.content === "string" ? choice.delta.content : "";
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: authorization ? "server_configuration_error" : "login_required" }, authorization ? 500 : 401);
  }

  try {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonResponse({ error: "invalid_json" }, 400); }
    const validation = BodySchema.safeParse(rawBody);
    if (!validation.success) return jsonResponse({ error: "invalid_request" }, 400);
    const { requestId, messages: inputMessages } = validation.data;
    if (inputMessages[inputMessages.length - 1]?.role !== "user") return jsonResponse({ error: "last_message_must_be_user" }, 400);
    if (!inputMessages[inputMessages.length - 1]?.content.trim()) return jsonResponse({ error: "message_required" }, 400);

    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: profileSettings } = await serviceClient.from("profiles")
      .select("preferences").eq("user_id", authData.user.id).maybeSingle();
    const profileMemory = getEnabledProfileMemory(profileSettings?.preferences);
    const recordExecution = async (slot: ModelSlot, status: "completed" | "failed", latencyMs: number, errorCode: string | null) => {
      const { error } = await serviceClient.from("ai_model_execution_logs").insert({
        user_id: authData.user.id,
        request_id: requestId,
        model_slot_id: slot.id,
        model_id: slot.modelId,
        status,
        latency_ms: latencyMs,
        error_code: errorCode,
      });
      if (error) console.error("Parallel AI metrics write failed", { code: error.code });
    };
    const { data: slotRows, error: slotsError } = await serviceClient
      .from("ai_model_slots")
      .select("id,display_name,model_id,is_enabled")
      .eq("is_enabled", true)
      .order("sort_order", { ascending: true })
      .limit(8);
    if (slotsError) return jsonResponse({ error: "model_configuration_unavailable" }, 503);
    const slots = (Array.isArray(slotRows) ? slotRows : []).map(parseModelSlot).filter((slot): slot is ModelSlot => slot !== null);
    if (slots.length === 0) return jsonResponse({ error: "no_models_enabled" }, 503);

    const { data: creditData, error: creditError } = await serviceClient.rpc("consume_ai_message_credit", {
      _user_id: authData.user.id,
      _request_id: requestId,
    });
    if (creditError || !isRecord(creditData)) return jsonResponse({ error: "credit_check_unavailable" }, 500);
    if (creditData.error === "duplicate_request") return jsonResponse(creditData, 409, creditHeaders(creditData));
    if (creditData.error === "insufficient_credits") return jsonResponse(creditData, 402, creditHeaders(creditData));
    if (creditData.allowed !== true) return jsonResponse({ error: "credit_check_unavailable" }, 500);

    const systemMessage: Message = {
      role: "system",
      content: `${NATURAL_RESPONSE_STYLE}\n\nতুমি SSC Master AI, বাংলাদেশের শিক্ষার্থীদের সহায়ক শিক্ষক। ব্যবহারকারীর সর্বশেষ প্রশ্নের উত্তর তার ভাষায় পরিষ্কারভাবে দাও। সত্যতা নিয়ে অনিশ্চিত হলে তা বলো। Unsafe বা বানানো link তৈরি কোরো না। কোনো বিগত বোর্ড/স্কুল/Cadet College প্রশ্ন বা সালকে উৎস ছাড়া সত্য বলে দাবি কোরো না; বানানো প্রশ্নকে AI-generated practice বলো।`,
    };
    const personalizedMessages = inputMessages.map((message, index) => index === inputMessages.length - 1
      ? { ...message, content: addProfileMemoryToRequest(profileMemory, message.content) }
      : message);
    const modelMessages: Message[] = [systemMessage, ...personalizedMessages];
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const emit = (event: Record<string, unknown>) => {
          try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)); } catch { /* Client closed the stream. */ }
        };
        const tasks = slots.map(async (slot) => {
          const startedAt = Date.now();
          emit({ type: "model-start", id: slot.id, name: slot.displayName });
          try {
            const modelStream = await startModelStream(slot.modelId, modelMessages, req.signal, `${requestId}:${slot.id}`);
            emit({ type: "model-generating", id: slot.id });
            for await (const event of modelStream) {
              const content = extractTextDelta(event);
              if (content) emit({ type: "model-delta", id: slot.id, content });
            }
            const latencyMs = Date.now() - startedAt;
            await recordExecution(slot, "completed", latencyMs, null);
            emit({ type: "model-complete", id: slot.id, latencyMs });
          } catch (error) {
            const errorCode = isRecord(error) && typeof error.code === "string" ? error.code : "provider_error";
            console.error("Parallel AI model failed", { modelId: slot.modelId, code: errorCode });
            await recordExecution(slot, "failed", Date.now() - startedAt, errorCode);
            emit({ type: "model-failed", id: slot.id, message: "এই মডেলটি এখন উত্তর দিতে পারেনি।" });
          }
        });

        void Promise.all(tasks).then(() => {
          emit({ type: "all-complete" });
          try { controller.close(); } catch { /* Client already closed the stream. */ }
        }).catch(() => {
          try { controller.close(); } catch { /* Client already closed the stream. */ }
        });
      },
    });
    return new Response(stream, {
      status: 200,
      headers: { ...corsHeaders, ...creditHeaders(creditData), "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
    });
  } catch (error) {
    console.error("Parallel AI request failed", { code: error instanceof Error ? error.message : "unknown_error" });
    return jsonResponse({ error: "ai_unavailable" }, 502);
  }
});