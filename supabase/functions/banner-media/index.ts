import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import {
  buildBannerAssetUrl,
  getScheduledBannerAssetPath,
  getScheduledBannerRows,
  type BannerMediaRow,
} from "../_shared/banner-media.ts";

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const proxyActiveBannerAsset = async (req: Request, url: string, serviceRoleKey: string): Promise<Response> => {
  const requestUrl = new URL(req.url);
  const bannerId = requestUrl.searchParams.get("banner");
  const assetKind = requestUrl.searchParams.get("asset");
  if (!bannerId || (assetKind !== "image" && assetKind !== "video")) {
    return jsonResponse({ error: "invalid_banner_asset" }, 400);
  }

  const serviceClient = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { data: banner, error: bannerError } = await serviceClient
    .from("app_banners")
    .select("id,title,description,image_path,video_path,cta_text,target_url,starts_at,expires_at,is_active")
    .eq("id", bannerId)
    .maybeSingle();
  if (bannerError) return jsonResponse({ error: "banner_media_unavailable" }, 503);

  const path = getScheduledBannerAssetPath((banner ?? null) as BannerMediaRow | null, assetKind, Date.now());
  if (!path) return jsonResponse({ error: "banner_asset_unavailable" }, 404);

  const { data: signedAsset, error: signingError } = await serviceClient
    .storage.from("app-banners-public")
    .createSignedUrl(path, 30);
  if (signingError || !signedAsset?.signedUrl) return jsonResponse({ error: "banner_asset_unavailable" }, 404);

  const upstreamHeaders = new Headers();
  const range = req.headers.get("Range");
  if (range && /^bytes=\d*-\d*$/.test(range)) upstreamHeaders.set("Range", range);
  const upstream = await fetch(signedAsset.signedUrl, { method: req.method, headers: upstreamHeaders });
  if (!upstream.ok && upstream.status !== 416) return jsonResponse({ error: "banner_asset_unavailable" }, 502);

  const responseHeaders = new Headers(corsHeaders);
  for (const headerName of ["Accept-Ranges", "Content-Length", "Content-Range", "Content-Type", "ETag", "Last-Modified"]) {
    const headerValue = upstream.headers.get(headerName);
    if (headerValue) responseHeaders.set(headerName, headerValue);
  }
  responseHeaders.set("Cache-Control", "no-store, max-age=0");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("Access-Control-Expose-Headers", "Accept-Ranges, Content-Length, Content-Range, Content-Type");
  return new Response(req.method === "HEAD" ? null : upstream.body, { status: upstream.status, headers: responseHeaders });
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST" && req.method !== "GET" && req.method !== "HEAD") return jsonResponse({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "banner_media_unavailable" }, 503);

  try {
    if (req.method === "GET" || req.method === "HEAD") return await proxyActiveBannerAsset(req, url, serviceRoleKey);

    const publicClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const now = new Date().toISOString();
    const { data: rows, error: rowsError } = await publicClient
      .from("app_banners")
      .select("id,title,description,image_path,video_path,cta_text,target_url,starts_at,expires_at,is_active")
      .eq("is_active", true)
      .lte("starts_at", now)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order("display_order", { ascending: true })
      .limit(8);

    if (rowsError) return jsonResponse({ error: "banner_media_unavailable" }, 503);
    const banners = getScheduledBannerRows((rows ?? []) as BannerMediaRow[]);
    const result = banners.flatMap((banner) => {
      const imageUrl = getScheduledBannerAssetPath(banner, "image")
        ? buildBannerAssetUrl(req.url, banner.id, "image")
        : undefined;
      const videoUrl = getScheduledBannerAssetPath(banner, "video")
        ? buildBannerAssetUrl(req.url, banner.id, "video")
        : undefined;
      if (!imageUrl && !videoUrl) return [];
      return [{
        id: banner.id,
        title: banner.title,
        description: banner.description,
        cta_text: banner.cta_text,
        target_url: banner.target_url,
        image_url: imageUrl ?? null,
        video_url: videoUrl ?? null,
      }];
    });

    return jsonResponse({ banners: result });
  } catch (error) {
    console.error("Banner media delivery failed", { code: error instanceof Error ? error.name : "unknown_error" });
    return jsonResponse({ error: "banner_media_unavailable" }, 500);
  }
});