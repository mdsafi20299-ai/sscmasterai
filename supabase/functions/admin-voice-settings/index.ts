import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const BodySchema = z.union([
  z.object({ action: z.literal("get") }).strict(),
  z.object({
    action: z.literal("set"),
    voiceCreditsPerSession: z.number().int().min(0).max(100),
    chatCreditsPerMessage: z.number().int().min(0).max(100),
    voiceBillingEnabled: z.boolean(),
    messageBillingEnabled: z.boolean(),
  }).strict(),
  z.object({ action: z.literal("set"), credits: z.number().int().min(0).max(100) }).strict(),
]);

const jsonResponse = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey) {
    return jsonResponse({ error: authorization ? "server_configuration_error" : "login_required" }, authorization ? 500 : 401);
  }

  const bodyResult = BodySchema.safeParse(await req.json().catch(() => null));
  if (!bodyResult.success) return jsonResponse({ error: "invalid_request", fields: bodyResult.error.flatten().fieldErrors }, 400);

  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

  const current = await client.rpc("admin_get_ai_credit_settings");
  if (current.error || typeof current.data !== "object" || current.data === null || Array.isArray(current.data)) {
    const isDenied = current.error?.message.includes("Super Admin access required") ?? false;
    return jsonResponse({ error: isDenied ? "super_admin_required" : "credit_settings_unavailable" }, isDenied ? 403 : 500);
  }
  const currentSettings = current.data as Record<string, unknown>;
  if (bodyResult.data.action === "get") return jsonResponse({
    voiceCreditsPerMessage: currentSettings.voice_credits_per_session,
    voiceCreditsPerSession: currentSettings.voice_credits_per_session,
    chatCreditsPerMessage: currentSettings.chat_credits_per_message,
    voiceBillingEnabled: currentSettings.voice_billing_enabled,
    messageBillingEnabled: currentSettings.message_billing_enabled,
  });

  const settings = "credits" in bodyResult.data
    ? {
      voiceCreditsPerSession: bodyResult.data.credits,
      chatCreditsPerMessage: currentSettings.chat_credits_per_message,
      voiceBillingEnabled: currentSettings.voice_billing_enabled,
      messageBillingEnabled: currentSettings.message_billing_enabled,
    }
    : bodyResult.data;
  const result = await client.rpc("admin_set_ai_credit_settings", {
    _voice_credits_per_session: settings.voiceCreditsPerSession,
    _chat_credits_per_message: settings.chatCreditsPerMessage,
    _voice_billing_enabled: settings.voiceBillingEnabled,
    _message_billing_enabled: settings.messageBillingEnabled,
  });
  if (result.error || typeof result.data !== "object" || result.data === null || Array.isArray(result.data)) {
    const isDenied = result.error?.message.includes("Super Admin access required") ?? false;
    return jsonResponse({ error: isDenied ? "super_admin_required" : "credit_settings_not_saved" }, isDenied ? 403 : 500);
  }
  const saved = result.data as Record<string, unknown>;
  return jsonResponse({
    voiceCreditsPerMessage: saved.voice_credits_per_session,
    voiceCreditsPerSession: saved.voice_credits_per_session,
    chatCreditsPerMessage: saved.chat_credits_per_message,
    voiceBillingEnabled: saved.voice_billing_enabled,
    messageBillingEnabled: saved.message_billing_enabled,
  });
});