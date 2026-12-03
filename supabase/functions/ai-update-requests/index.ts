import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

const PersonalKeySchema = z.enum(["profile_name", "language", "chat_history_enabled", "ai_memory_enabled"]);
const UpdateRequestSchema = z.object({
  scope: z.enum(["personal", "application"]),
  updateName: z.string().trim().min(1).max(120),
  targetFeature: z.string().trim().min(1).max(120),
  currentConfiguration: z.string().max(1000).default(""),
  requestedChanges: z.string().trim().min(1).max(4000),
  description: z.string().trim().min(1).max(4000),
  expectedResult: z.string().trim().min(1).max(1000),
  additionalInstructions: z.string().max(1000).default(""),
  personalSettingKey: PersonalKeySchema.nullable().optional(),
  personalSettingValue: z.string().max(120).nullable().optional(),
}).strict();

const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("submit"), request: UpdateRequestSchema }).strict(),
  z.object({ action: z.literal("apply-personal"), requestId: z.string().uuid() }).strict(),
]);

const jsonResponse = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

const containsCredential = (value: string) =>
  /(?:password|passcode|passphrase|\botp\b|api[\s_-]*key|access[\s_-]*token|refresh[\s_-]*token|private[\s_-]*key|secret|পাসওয়ার্ড|পাসকোড|ওটিপি|গোপন কোড|এপিআই কী)/iu.test(value);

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

  if (parsed.data.action === "apply-personal") {
    const { data, error } = await serviceClient.rpc("apply_personal_ai_update", {
      _user_id: authData.user.id,
      _request_id: parsed.data.requestId,
    });
    if (error || !data || typeof data !== "object" || Array.isArray(data)) {
      return jsonResponse({ error: "personal_update_not_applied" }, error ? 409 : 500);
    }
    return jsonResponse(data as Record<string, unknown>);
  }

  const request = parsed.data.request;
  const combinedText = [request.updateName, request.targetFeature, request.currentConfiguration, request.requestedChanges, request.description, request.expectedResult, request.additionalInstructions].join("\n");
  if (containsCredential(combinedText)) return jsonResponse({ error: "credentials_not_allowed" }, 400);
  if (request.scope === "personal") {
    if (!request.personalSettingKey || typeof request.personalSettingValue !== "string") {
      return jsonResponse({ error: "supported_personal_setting_required" }, 400);
    }
    if (request.personalSettingKey === "profile_name" && request.personalSettingValue.trim().length === 0) {
      return jsonResponse({ error: "invalid_profile_name" }, 400);
    }
    if (request.personalSettingKey === "language" && !["bn", "en"].includes(request.personalSettingValue)) {
      return jsonResponse({ error: "invalid_language" }, 400);
    }
    if (["chat_history_enabled", "ai_memory_enabled"].includes(request.personalSettingKey) && !["true", "false"].includes(request.personalSettingValue)) {
      return jsonResponse({ error: "invalid_boolean_setting" }, 400);
    }
  } else if (request.personalSettingKey || request.personalSettingValue) {
    return jsonResponse({ error: "application_request_cannot_set_personal_preferences" }, 400);
  }

  const { data, error } = await serviceClient.rpc("submit_ai_update_request", {
    _user_id: authData.user.id,
    _scope: request.scope,
    _update_name: request.updateName,
    _target_feature: request.targetFeature,
    _current_configuration: request.currentConfiguration,
    _requested_changes: request.requestedChanges,
    _description: request.description,
    _expected_result: request.expectedResult,
    _additional_instructions: request.additionalInstructions,
    _personal_setting_key: request.personalSettingKey ?? null,
    _personal_setting_value: request.personalSettingValue ?? null,
  });
  if (error || typeof data !== "string") return jsonResponse({ error: "update_request_not_saved" }, 500);
  return jsonResponse({ id: data, status: request.scope === "personal" ? "submitted" : "submitted" });
});