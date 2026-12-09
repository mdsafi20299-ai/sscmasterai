export const MAX_REEL_VIDEO_BYTES = 100 * 1024 * 1024;
export const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

export const isReelsFeedAtEnd = (scrollTop: number, clientHeight: number, scrollHeight: number, threshold = 40): boolean =>
  scrollHeight > clientHeight && scrollTop + clientHeight >= scrollHeight - threshold;

export type ReelsFeedEndAction = "none" | "load-more" | "restart";

export const getReelsFeedEndAction = (atEnd: boolean, hasMore: boolean, isLoading: boolean, visibleCount: number): ReelsFeedEndAction => {
  if (!atEnd || isLoading || visibleCount < 2) return "none";
  return hasMore ? "load-more" : "restart";
};

export type ReelsMediaKind = "image" | "video";

export const mediaKindForFile = (file: Pick<File, "type">): ReelsMediaKind | null => {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "image";
  return null;
};

export const getStoryExpiry = (from: Date = new Date()): string =>
  new Date(from.getTime() + STORY_LIFETIME_MS).toISOString();

export const createReelsHandle = (userId: string): string => {
  const suffix = userId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20);
  return `ssc${suffix}`.slice(0, 30);
};

export const normalizeReelsUsername = (username: string): string | null => {
  const normalized = username.trim().replace(/^@/, "").toLowerCase();
  return /^[a-z0-9._]{3,30}$/.test(normalized) ? normalized : null;
};

export const extractReelsHashtags = (caption: string): string[] => {
  const matches = caption.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? [];
  return [...new Set(matches.map((tag) => tag.toLocaleLowerCase()))];
};

export const createReelsPostShareUrl = (origin: string, videoId: string): string =>
  `${origin}/ssc-reels?video=${encodeURIComponent(videoId)}`;

export const createReelsProfileShareUrl = (origin: string, handle: string): string =>
  `${origin}/ssc-reels?tab=profile&user=${encodeURIComponent(handle)}`;

export const mediaFileExtension = (name: string, fallback: string): string => {
  const extension = name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  return extension && extension.length <= 8 ? extension : fallback;
};