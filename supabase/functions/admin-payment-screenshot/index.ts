import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createPrivatePaymentScreenshotResponse, isSafePaymentScreenshotPath } from "../_shared/payment-screenshot.ts";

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
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "screenshot_unavailable" }, 503);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "login_required" }, 401);
    const { data: isSuperAdmin, error: roleError } = await userClient.rpc("is_super_admin");
    if (roleError) return jsonResponse({ error: "role_check_unavailable" }, 503);
    if (isSuperAdmin !== true) return jsonResponse({ error: "not_authorized" }, 403);

    let body: unknown;
    try { body = await req.json(); } catch { return jsonResponse({ error: "invalid_json" }, 400); }
    if (typeof body !== "object" || body === null || Array.isArray(body) || !("path" in body)) {
      return jsonResponse({ error: "invalid_request" }, 400);
    }
    const path = (body as { path?: unknown }).path;
    if (!isSafePaymentScreenshotPath(path)) return jsonResponse({ error: "invalid_screenshot_path" }, 400);

    const serviceClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: file, error } = await serviceClient.storage.from("payment-screenshots").download(path);
    if (error || !file) return jsonResponse({ error: "screenshot_unavailable" }, 404);
    const response = createPrivatePaymentScreenshotResponse(file, path, corsHeaders);
    return response ?? jsonResponse({ error: "screenshot_unavailable" }, 404);
  } catch (error) {
    console.error("Admin payment screenshot signing failed", { code: error instanceof Error ? error.name : "unknown_error" });
    return jsonResponse({ error: "screenshot_unavailable" }, 500);
  }
});