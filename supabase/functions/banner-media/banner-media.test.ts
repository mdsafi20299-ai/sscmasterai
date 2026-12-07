import {
  buildBannerAssetUrl,
  getScheduledBannerAssetPath,
  getScheduledBannerRows,
  isSafeBannerObjectPath,
  type BannerMediaRow,
} from "../_shared/banner-media.ts";

const banner = (overrides: Partial<BannerMediaRow> = {}): BannerMediaRow => ({
  id: "banner-1",
  title: "Scheduled banner",
  description: "",
  image_path: "public/banner.png",
  video_path: null,
  cta_text: null,
  target_url: null,
  starts_at: "2026-11-28T00:00:00.000Z",
  expires_at: null,
  is_active: true,
  ...overrides,
});

Deno.test("only currently active, scheduled banners are returned", () => {
  const rows = getScheduledBannerRows([
    banner(),
    banner({ id: "inactive", is_active: false }),
    banner({ id: "future", starts_at: "2026-11-29T00:00:00.000Z" }),
    banner({ id: "expired", expires_at: "2026-11-28T12:00:00.000Z" }),
  ], Date.parse("2026-11-28T16:00:00.000Z"));

  if (rows.length !== 1 || rows[0]?.id !== "banner-1") {
    throw new Error("Only active banners within their schedule may be signed.");
  }
});

Deno.test("banner signing accepts only flat public filenames", () => {
  if (!isSafeBannerObjectPath("public/banner-123.png")) {
    throw new Error("A valid public banner filename must be accepted.");
  }
  for (const path of ["private/banner.png", "public/../secret.png", "public/subfolder/banner.png", null]) {
    if (isSafeBannerObjectPath(path)) {
      throw new Error("Only flat public banner filenames may be signed.");
    }
  }
});

Deno.test("media routes resolve only assets from currently active scheduled banners", () => {
  const now = Date.parse("2026-11-28T16:00:00.000Z");
  if (getScheduledBannerAssetPath(banner(), "image", now) !== "public/banner.png") {
    throw new Error("An active scheduled banner image should be served.");
  }
  if (getScheduledBannerAssetPath(banner({ is_active: false }), "image", now) !== null) {
    throw new Error("A withdrawn banner image must stop being served immediately.");
  }
  if (getScheduledBannerAssetPath(banner({ expires_at: "2026-11-28T12:00:00.000Z" }), "image", now) !== null) {
    throw new Error("An expired banner image must not be served.");
  }
});

Deno.test("banner media links contain only a banner id and asset kind", () => {
  const url = new URL(buildBannerAssetUrl("https://example.test/functions/v1/banner-media?token=secret", "banner-1", "image"));
  if (url.searchParams.get("banner") !== "banner-1" || url.searchParams.get("asset") !== "image") {
    throw new Error("The media route must identify the active banner asset.");
  }
  if (url.searchParams.has("token")) throw new Error("A storage capability must not be exposed in the banner link.");
});