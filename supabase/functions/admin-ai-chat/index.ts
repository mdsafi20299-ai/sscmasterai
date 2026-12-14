import { GatewayError, PaymentRequiredError, streamChatCompletion, type ChatRequest } from "npm:@lovable.dev/ai-gateway";
import { geminiConfigured, openGeminiChatStream } from "../_shared/gemini-fallback.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { NATURAL_RESPONSE_STYLE } from "../_shared/response-style.ts";
import { untrustedHistory } from "../_shared/untrusted-history.ts";

const BodySchema = z.object({
  requestId: z.string().uuid(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(100_000) }).strict()).min(1).max(60),
}).strict();

const jsonResponse = (body: Record<string, unknown>, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey) return jsonResponse({ error: "login_required" }, 401);

  try {
    const client = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData.user) return jsonResponse({ error: "login_required" }, 401);
    const { data: allowed, error: roleError } = await client.rpc("is_super_admin");
    if (roleError || allowed !== true) return jsonResponse({ error: "admin_access_denied" }, 403);

    let raw: unknown;
    try { raw = await req.json(); } catch { return jsonResponse({ error: "invalid_json" }, 400); }
    const validation = BodySchema.safeParse(raw);
    if (!validation.success) return jsonResponse({ error: "invalid_request" }, 400);
    const { requestId, messages } = validation.data;
    if (messages[messages.length - 1]?.role !== "user") return jsonResponse({ error: "last_message_must_be_user" }, 400);

    const { data: stats } = await client.rpc("admin_stats");
    const systemMessage = `${NATURAL_RESPONSE_STYLE}

তুমি SSC Master AI Admin Assistant। সংক্ষিপ্ত, পেশাদারভাবে সাহায্য করো।

অনুমোদিত বাস্তব পৃষ্ঠাগুলো: Users /admin/users, Payment Review /admin/payments, Coins /admin/coins, Banner & Ads /admin/banners, AI Models /admin/models, Audit History /admin/audit।
এই chat-এর একমাত্র write action হলো allowlisted learning content draft; JSON preview দেখাও, কিন্তু Admin স্পষ্টভাবে Publish নিশ্চিত না করা পর্যন্ত কিছু সংরক্ষণ কোরো না। Payment, coin, account, banner ও model পরিবর্তন তাদের নিজস্ব Super Admin পৃষ্ঠায় করতে হবে; সেই কাজগুলো সম্পন্ন হয়েছে বলে কখনো দাবি কোরো না।
Password, API key বা অন্যের account details চাইবে না বা প্রকাশ করবে না।
বর্তমান aggregate Admin statistics (এই snapshot-এ নির্দিষ্ট তারিখের revenue নেই): ${JSON.stringify(stats ?? {})}`;
    const request = {
      model: "openai/gpt-6-astra",
      messages: [{ role: "system" as const, content: systemMessage }, ...untrustedHistory(messages)],
      reasoning_effort: "low",
    } satisfies ChatRequest;
    let response: Response;
    try {
      response = (await streamChatCompletion(request, { signal: req.signal, runId: requestId })).toResponse();
    } catch (gatewayError) {
      // Lovable AI refused before any text: answer from the owner's Gemini key.
      if (!(gatewayError instanceof GatewayError) || gatewayError.httpStatus === 403 || !geminiConfigured()) throw gatewayError;
      response = await openGeminiChatStream(request.messages, req.signal);
    }
    return new Response(response.body, {
      status: response.status,
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
    });
  } catch (error) {
    console.error("Admin AI request failed", { code: error instanceof Error ? error.name : "unknown_error" });
    if (error instanceof PaymentRequiredError) return jsonResponse({ error: "workspace_credits_exhausted" }, 402);
    return jsonResponse({ error: "admin_ai_unavailable" }, 502);
  }
});