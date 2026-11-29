import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { canBootstrapSuperAdmin } from "../_shared/adminBootstrapRules.ts";

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ")) return jsonResponse({ error: "login_required" }, 401);
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "bootstrap_unavailable" }, 503);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);

    const { data: alreadySuperAdmin, error: roleError } = await userClient.rpc("is_super_admin");
    if (roleError) return jsonResponse({ error: "role_check_unavailable" }, 503);

    const email = authData.user.email?.trim().toLowerCase() ?? "";
    const emailConfirmed = Boolean(authData.user.email_confirmed_at);
    const serviceClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });

    const { data: allowedEmail, error: allowlistError } = email
      ? await serviceClient
        .from("super_admin_email_allowlist")
        .select("email")
        .eq("email", email)
        .maybeSingle()
      : { data: null, error: null };
    if (allowlistError) return jsonResponse({ error: "allowlist_check_unavailable" }, 503);

    const eligible = canBootstrapSuperAdmin({
      alreadySuperAdmin: alreadySuperAdmin === true,
      emailConfirmed,
      emailAllowlisted: Boolean(allowedEmail),
    });
    if (!eligible) return jsonResponse({ error: "admin_access_denied" }, 403);

    const { data: granted, error: grantError } = await serviceClient.rpc("bootstrap_allowlisted_super_admin", {
      _user_id: authData.user.id,
    });
    if (grantError || granted !== true) return jsonResponse({ error: "admin_access_denied" }, 403);

    return jsonResponse({ success: true });
  } catch (error) {
    console.error("Admin bootstrap failed", { code: error instanceof Error ? error.name : "unknown_error" });
    return jsonResponse({ error: "bootstrap_unavailable" }, 500);
  }
});