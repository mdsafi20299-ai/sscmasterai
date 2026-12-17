export const HOME_BANNER_INTERVAL_MS = 5600;

export function nextHomeBannerIndex(current: number, count: number, direction = 1): number {
  if (count <= 0) return 0;
  return ((current + direction) % count + count) % count;
}

/** Home carousel order chosen by the owner: the new feature banners lead, then every active Admin promotion. */
export function orderHomeSlides<Slide>(featureSlides: readonly Slide[], adminPromotions: readonly Slide[]): Slide[] {
  return [...featureSlides, ...adminPromotions];
}
