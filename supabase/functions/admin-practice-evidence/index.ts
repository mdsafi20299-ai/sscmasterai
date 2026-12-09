import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isClaimEvidenceAttachment, isSafePracticeEvidencePath } from "./access.ts";

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function fileResponse(file: Blob, path: string) {
  const rawName = path.split("/").at(-1) ?? "practice-evidence";
  const filename = rawName.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 128) || "practice-evidence";
  const fileType = file.type.toLowerCase();
  const inlineTypes = new Set([
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "application/pdf", "video/mp4", "video/webm", "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg",
  ]);
  const canDisplayInline = inlineTypes.has(fileType);
  const headers = new Headers(corsHeaders);
  headers.set("Content-Type", canDisplayInline ? fileType : "application/octet-stream");
  headers.set("Content-Disposition", `${canDisplayInline ? "inline" : "attachment"}; filename="${filename}"`);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(file, { status: 200, headers });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ")) return jsonResponse({ error: "login_required" }, 401);
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "evidence_unavailable" }, 503);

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
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonResponse({ error: "invalid_request" }, 400);
    }
    const claimId = (body as Record<string, unknown>).claimId;
    const path = (body as Record<string, unknown>).path;
    if (!isUuid(claimId) || !isSafePracticeEvidencePath(path)) return jsonResponse({ error: "invalid_request" }, 400);

    const { data: evidence, error: evidenceError } = await userClient.rpc("admin_get_coin_reward_claim_evidence", {
      _claim_id: claimId,
    });
    if (evidenceError || !isClaimEvidenceAttachment(evidence, path)) {
      return jsonResponse({ error: "evidence_unavailable" }, 404);
    }

    const serviceClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: file, error: storageError } = await serviceClient.storage
      .from("skill-practice-files")
      .download(path);
    if (storageError || !file) return jsonResponse({ error: "evidence_unavailable" }, 404);
    return fileResponse(file, path);
  } catch (error) {
    console.error("Admin practice evidence retrieval failed", {
      code: error instanceof Error ? error.name : "unknown_error",
    });
    return jsonResponse({ error: "evidence_unavailable" }, 500);
  }
});