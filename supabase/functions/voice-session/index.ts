import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), sessionId: z.string().uuid() }).strict(),
  z.object({ action: z.literal("end"), sessionId: z.string().uuid() }).strict(),
]);

const jsonResponse = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: authorization ? "server_configuration_error" : "login_required" }, authorization ? 500 : 401);
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonResponse({ error: "invalid_request", fields: parsed.error.flatten().fieldErrors }, 400);

  const authClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

  const serviceClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { action, sessionId } = parsed.data;
  const result = action === "start"
    ? await serviceClient.rpc("start_ai_voice_session", { _user_id: authData.user.id, _session_id: sessionId })
    : await serviceClient.rpc("end_ai_voice_session", { _user_id: authData.user.id, _session_id: sessionId });

  if (result.error || !result.data || typeof result.data !== "object" || Array.isArray(result.data)) {
    return jsonResponse({ error: "voice_session_unavailable" }, 500);
  }
  const data = result.data as Record<string, unknown>;
  if (action === "start" && data.allowed === false) {
    const error = typeof data.error === "string" ? data.error : "voice_session_unavailable";
    return jsonResponse({ ...data, error }, error === "insufficient_credits" ? 402 : 409);
  }
  if (action === "end" && data.error === "voice_session_not_found") return jsonResponse(data, 404);
  return jsonResponse(data);
});