export interface BannerMediaRow {
  id: string;
  title: string;
  description: string;
  image_path: string | null;
  video_path: string | null;
  cta_text: string | null;
  target_url: string | null;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
}

export const isSafeBannerObjectPath = (value: unknown): value is string =>
  typeof value === "string" && /^public\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(value);

export const getScheduledBannerRows = (rows: BannerMediaRow[], now = Date.now()) =>
  rows.filter((row) => {
    const startsAt = Date.parse(row.starts_at);
    const expiresAt = row.expires_at === null ? null : Date.parse(row.expires_at);
    return row.is_active && Number.isFinite(startsAt) && startsAt <= now &&
      (expiresAt === null || (Number.isFinite(expiresAt) && expiresAt > now));
  }).slice(0, 8);

export type BannerAssetKind = "image" | "video";

export const getScheduledBannerAssetPath = (
  row: BannerMediaRow | null,
  assetKind: unknown,
  now = Date.now(),
): string | null => {
  if (!row || (assetKind !== "image" && assetKind !== "video")) return null;
  const current = getScheduledBannerRows([row], now)[0];
  if (!current) return null;
  const path = assetKind === "image" ? current.image_path : current.video_path;
  return isSafeBannerObjectPath(path) ? path : null;
};

export const buildBannerAssetUrl = (functionUrl: string, bannerId: string, assetKind: BannerAssetKind): string => {
  const url = new URL(functionUrl);
  url.search = "";
  url.hash = "";
  url.searchParams.set("banner", bannerId);
  url.searchParams.set("asset", assetKind);
  return url.toString();
};