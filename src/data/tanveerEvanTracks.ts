export type AuthorizedTrack = {
  id: string;
  title: string;
  artist: string;
  videoId: string;
  sourceUrl: string;
  language?: string;
  category?: string;
  isFeatured?: boolean;
  genre?: string;
};

export type SearchableMusicTrack = Pick<AuthorizedTrack, "title" | "artist" | "language" | "category" | "genre"> & { albumName?: string };

const languageNames: Record<string, string> = { bn: "Bangla Bengali বাংলা", hi: "Hindi", en: "English" };

export const matchesMusicTrackSearch = (track: SearchableMusicTrack, query: string): boolean => {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return true;
  const searchableText = [track.title, track.artist, track.albumName, track.language, track.language ? languageNames[track.language] : undefined, track.category, track.genre]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLocaleLowerCase();
  return searchableText.includes(term);
};

export const TANVEER_EVAN_TRACKS: AuthorizedTrack[] = [
  { id: "maine-royaan", title: "Maine Royaan", artist: "Tanveer Evan", videoId: "o7In7se2Kl4", sourceUrl: "https://www.youtube.com/watch?v=o7In7se2Kl4", language: "hi", category: "famous", isFeatured: true },
  { id: "akash", title: "Akash (আকাশ)", artist: "Tanveer Evan", videoId: "VNA-Ujp-opI", sourceUrl: "https://www.youtube.com/watch?v=VNA-Ujp-opI", language: "bn", category: "famous", isFeatured: true },
  { id: "kotha-diye-jao", title: "Kotha Diye Jao", artist: "Tanveer Evan", videoId: "80ZtKQU5l44", sourceUrl: "https://www.youtube.com/watch?v=80ZtKQU5l44", language: "bn", category: "famous", isFeatured: true },
  { id: "chuye-dekho-amay", title: "Chuye Dekho Amay (ছুঁয়ে দেখো আমায়)", artist: "Tanveer Evan", videoId: "e2mUj9rGSmQ", sourceUrl: "https://www.youtube.com/watch?v=e2mUj9rGSmQ", language: "bn", category: "famous", isFeatured: true },
  { id: "jaane-kyun", title: "Jaane Kyun", artist: "Tanveer Evan", videoId: "kK38gWsXQ_0", sourceUrl: "https://www.youtube.com/watch?v=kK38gWsXQ_0", language: "hi", category: "famous", isFeatured: false },
];

export const TANVEER_EVAN_CHANNEL = "https://www.youtube.com/@TanveerEvan";

export const ARIJIT_SINGH_TRACKS: AuthorizedTrack[] = [
  { id: "kesariya", title: "Kesariya", artist: "Arijit Singh", videoId: "BddP6PYo2gs", sourceUrl: "https://www.youtube.com/watch?v=BddP6PYo2gs", language: "hi", category: "famous", isFeatured: true },
];

export const ARIJIT_SINGH_CHANNEL = "https://www.youtube.com/@Official_ArijitSingh";

export const SHREYA_GHOSHAL_TRACKS: AuthorizedTrack[] = [
  { id: "qJa_WD5mNho", title: "Bairi Piya", artist: "Shreya Ghoshal", videoId: "qJa_WD5mNho", sourceUrl: "https://www.youtube.com/watch?v=qJa_WD5mNho", language: "hi", category: "famous", isFeatured: true },
];

export const SHREYA_GHOSHAL_CHANNEL = "https://www.youtube.com/@ShreyaGhoshalOfficial";
export const AUTHORIZED_MUSIC_TRACKS: AuthorizedTrack[] = [...TANVEER_EVAN_TRACKS, ...ARIJIT_SINGH_TRACKS, ...SHREYA_GHOSHAL_TRACKS];

export const isOfficialYoutubeTrack = (track: Pick<AuthorizedTrack, "videoId" | "sourceUrl">): boolean =>
  /^[\w-]{11}$/.test(track.videoId) &&
  track.sourceUrl === `https://www.youtube.com/watch?v=${track.videoId}`;