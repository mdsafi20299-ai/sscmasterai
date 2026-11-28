import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { adminUserActionError } from "../_shared/adminUserActionRules.ts";

const BodySchema = z.object({
  action: z.enum(["send_password_reset", "suspend", "restore"]),
  userId: z.string().uuid(),
  reason: z.string().trim().max(200).optional(),
}).strict();

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const safeOrigin = (value: string | null): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    const allowedHost = url.hostname === "localhost" || url.hostname.endsWith(".lovable.app") || url.hostname.endsWith(".lovable.dev");
    return url.protocol === "https:" && allowedHost ? url.origin : url.hostname === "localhost" && url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "login_required" }, 401);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: actor, error: authError } = await userClient.auth.getUser();
    if (authError || !actor.user) return jsonResponse({ error: "login_required" }, 401);
    const { data: isSuperAdmin, error: roleError } = await userClient.rpc("is_super_admin");

    let raw: unknown;
    try { raw = await req.json(); } catch { return jsonResponse({ error: "invalid_json" }, 400); }
    const validation = BodySchema.safeParse(raw);
    if (!validation.success) return jsonResponse({ error: "invalid_request" }, 400);
    const { action, userId } = validation.data;
    const reason = validation.data.reason?.trim() ?? "";
    const ruleError = adminUserActionError(!roleError && isSuperAdmin === true, action, actor.user.id, userId, reason);
    if (ruleError) return jsonResponse({ error: ruleError }, ruleError === "admin_access_denied" ? 403 : 400);

    const serviceClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: targetResult, error: targetError } = await serviceClient.auth.admin.getUserById(userId);
    const targetEmail = targetResult.user?.email;
    if (targetError || !targetResult.user) return jsonResponse({ error: "user_not_found" }, 404);

    if (action === "send_password_reset") {
      if (!targetEmail) return jsonResponse({ error: "reset_unavailable" }, 400);
      const origin = safeOrigin(req.headers.get("Origin"));
      if (!origin) return jsonResponse({ error: "invalid_app_origin" }, 400);
      const mailClient = createClient(url, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      });
      const { error } = await mailClient.auth.resetPasswordForEmail(targetEmail, { redirectTo: `${origin}/reset-password` });
      if (error) return jsonResponse({ error: "reset_email_failed" }, 502);
    } else {
      const banDuration = action === "suspend" ? "876000h" : "none";
      const { error } = await serviceClient.auth.admin.updateUserById(userId, { ban_duration: banDuration });
      if (error) return jsonResponse({ error: "account_status_update_failed" }, 502);
    }

    const actionName = action === "send_password_reset" ? "user.password_reset_requested" : action === "suspend" ? "user.suspend" : "user.restore";
    const { error: auditError } = await serviceClient.from("admin_audit_logs").insert({
      actor_user_id: actor.user.id,
      target_user_id: userId,
      action: actionName,
      resource_type: "user",
      resource_id: userId,
      reason: reason || "Secure password reset email requested",
      details: { outcome: action === "send_password_reset" ? "email_requested" : action === "suspend" ? "suspended" : "restored" },
    });
    if (auditError) return jsonResponse({ error: "action_completed_audit_unavailable" }, 500);
    return jsonResponse({ success: true, action });
  } catch (error) {
    console.error("Admin user action failed", { code: error instanceof Error ? error.name : "unknown_error" });
    return jsonResponse({ error: "admin_user_action_unavailable" }, 500);
  }
});