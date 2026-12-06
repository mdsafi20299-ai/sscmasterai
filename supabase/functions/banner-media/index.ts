import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { getScheduledBannerRows, isSafeBannerObjectPath, type BannerMediaRow } from "../_shared/banner-media.ts";

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "banner_media_unavailable" }, 503);

  try {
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
    const paths = [...new Set(banners.flatMap((banner) => [banner.image_path, banner.video_path]
      .filter(isSafeBannerObjectPath)))];
    if (!paths.length) return jsonResponse({ banners: [] });

    const serviceClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    // Short-lived links only: a banner withdrawn or un-published after this
    // response stops working once the link expires instead of staying open.
    const { data: signedAssets, error: signingError } = await serviceClient
      .storage.from("app-banners-public")
      .createSignedUrls(paths, 300);
    if (signingError) return jsonResponse({ error: "banner_media_unavailable" }, 503);

    const signedUrls = new Map<string, string>();
    for (const asset of signedAssets ?? []) {
      if (asset.path && asset.signedUrl && !asset.error) signedUrls.set(asset.path, asset.signedUrl);
    }

    const result = banners.flatMap((banner) => {
      const imageUrl = isSafeBannerObjectPath(banner.image_path) ? signedUrls.get(banner.image_path) : undefined;
      const videoUrl = isSafeBannerObjectPath(banner.video_path) ? signedUrls.get(banner.video_path) : undefined;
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