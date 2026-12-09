import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (error: string, status: number) => new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json("method_not_allowed",405);
  const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_ANON_KEY"), serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization=req.headers.get("Authorization");
  if (!url || !key || !serviceKey) return json("media_unavailable",503);
  if (!authorization?.startsWith("Bearer ")) return json("login_required",401);
  try {
    const client=createClient(url,key,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
    const {data:auth,error:authError}=await client.auth.getUser();
    if (authError || !auth.user) return json("login_required",401);
    if (Number(req.headers.get("Content-Length"))>4096) return json("invalid_media_path",400);
    const body=await req.text();
    if (body.length>4096) return json("invalid_media_path",400);
    const {path}=JSON.parse(body);
    if (typeof path!=="string" || path.length>512 || path.includes("..") || path.startsWith("/") || path.includes("\\")) return json("invalid_media_path",400);
    const {data:allowed,error:permissionError}=await client.rpc("can_read_social_media",{_path:path});
    if (permissionError || allowed!==true) return json("media_unavailable",404);
    const service=createClient(url,serviceKey,{auth:{persistSession:false}});
    const {data:signed,error}=await service.storage.from("ssc-social-media").createSignedUrl(path,30);
    if (error || !signed?.signedUrl) return json("media_unavailable",404);
    // The upstream URL is never returned to the browser; every new read checks current access.
    const upstream=await fetch(signed.signedUrl);
    if (!upstream.ok) return json("media_unavailable",404);
    const headers=new Headers(corsHeaders);
    headers.set("Content-Type","application/octet-stream");
    headers.set("X-Media-Type",upstream.headers.get("Content-Type") ?? "application/octet-stream");
    headers.set("Access-Control-Expose-Headers","X-Media-Type");
    headers.set("Cache-Control","no-store, max-age=0");
    headers.set("X-Content-Type-Options","nosniff");
    headers.set("Content-Disposition","inline");
    return new Response(upstream.body,{headers});
  } catch { return json("media_unavailable",400); }
});
