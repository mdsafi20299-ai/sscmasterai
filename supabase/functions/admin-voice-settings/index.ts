import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get") }).strict(),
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

  const result = bodyResult.data.action === "get"
    ? await client.rpc("admin_get_ai_voice_usage_cost")
    : await client.rpc("admin_set_ai_voice_usage_cost", { _credits: bodyResult.data.credits });
  if (result.error) {
    const isDenied = result.error.message.includes("Super Admin access required");
    return jsonResponse({ error: isDenied ? "super_admin_required" : "voice_settings_unavailable" }, isDenied ? 403 : 500);
  }
  if (typeof result.data !== "number") return jsonResponse({ error: "voice_settings_unavailable" }, 500);
  return jsonResponse({ voiceCreditsPerMessage: result.data });
});