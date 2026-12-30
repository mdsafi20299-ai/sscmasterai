import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const AGENT_ID = "agent_9101mb34f6xsexcs14360dvttfsf";
const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const elevenLabsKey = Deno.env.get("ELEVENLABS_API_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey) {
    return jsonResponse({ error: authorization ? "server_configuration_error" : "login_required" }, authorization ? 500 : 401);
  }

  const authClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data, error } = await authClient.auth.getUser(authorization.slice(7).trim());
  if (error || !data.user) return jsonResponse({ error: "login_required" }, 401);
  const { data: isSuperAdmin, error: adminError } = await authClient.rpc("is_super_admin");
  if (adminError || isSuperAdmin !== true) return jsonResponse({ error: "owner_only" }, 403);
  if (!elevenLabsKey) return jsonResponse({ error: "elevenlabs_api_key_not_configured" }, 503);

  try {
    const endpoint = new URL("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url");
    endpoint.searchParams.set("agent_id", AGENT_ID);
    endpoint.searchParams.set("include_conversation_id", "false");
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { "xi-api-key": elevenLabsKey },
    });
    if (!response.ok) {
      const providerStatus = response.status;
      console.error("ElevenLabs agent token request failed", { status: providerStatus });
      const code = providerStatus === 401 || providerStatus === 403
        ? "elevenlabs_api_key_rejected"
        : providerStatus === 429
          ? "elevenlabs_rate_limited"
          : "elevenlabs_agent_unavailable";
      return jsonResponse({ error: code }, providerStatus === 429 ? 429 : 502);
    }
    const payload = await response.json() as { signed_url?: unknown };
    if (typeof payload.signed_url !== "string" || !payload.signed_url.startsWith("wss://")) {
      return jsonResponse({ error: "elevenlabs_invalid_session_response" }, 502);
    }
    return jsonResponse({ signedUrl: payload.signed_url, provider: "elevenlabs" });
  } catch (error) {
    console.error("ElevenLabs agent token error", error instanceof Error ? error.name : "unknown");
    return jsonResponse({ error: "elevenlabs_agent_unavailable" }, 502);
  }
});
