export type CatalogSong = {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  language: string;
  country: string;
  genre?: string | null;
  tags: string[];
  popularity: number;
  sort_order: number;
  external_url: string;
};

export const MUSIC_CATEGORIES = [
  { id: "all", label: "A–Z All Songs" },
  { id: "popular", label: "Popular Songs" },
  { id: "trending", label: "Trending Songs" },
  { id: "bn", label: "Bangla Songs" },
  { id: "hi", label: "Hindi Songs" },
  { id: "en", label: "English Songs" },
  { id: "ko", label: "Korean Songs" },
  { id: "international", label: "International Songs" },
  { id: "romantic", label: "Romantic Songs" },
  { id: "classical", label: "Classical Songs" },
  { id: "instrumental", label: "Instrumental" },
] as const;
export type MusicCategoryId = (typeof MUSIC_CATEGORIES)[number]["id"];
export const isMusicCategoryId = (value: string | null): value is MusicCategoryId => MUSIC_CATEGORIES.some((item) => item.id === value);

export const POPULAR_THRESHOLD = 90;
const MAIN_LANGUAGES = new Set(["bn", "hi", "en", "ko", "instrumental"]);
const LANGUAGE_NAMES: Record<string, string> = {
  bn: "Bangla Bengali বাংলা", hi: "Hindi হিন্দি", en: "English ইংরেজি", ko: "Korean কোরিয়ান", es: "Spanish", fr: "French", de: "German",
  it: "Italian", tr: "Turkish", ar: "Arabic", ja: "Japanese", ur: "Urdu", te: "Telugu", instrumental: "Instrumental",
};
export const languageLabel = (code: string) => LANGUAGE_NAMES[code]?.split(" ")[0] ?? code.toUpperCase();

export const inMusicCategory = (song: CatalogSong, category: MusicCategoryId): boolean => {
  switch (category) {
    case "all": return true;
    case "popular": return song.popularity >= POPULAR_THRESHOLD || song.tags.includes("popular");
    case "bn": case "hi": case "en": case "ko": return song.language === category;
    case "international": return !MAIN_LANGUAGES.has(song.language);
    case "instrumental": return song.language === "instrumental" || song.tags.includes("instrumental");
    default: return song.tags.includes(category);
  }
};

export const matchesCatalogSearch = (song: CatalogSong, query: string): boolean => {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return true;
  return [song.title, song.artist, song.album, song.language, LANGUAGE_NAMES[song.language], song.country, song.genre]
    .filter(Boolean).join(" ").toLocaleLowerCase().includes(term);
};

const byTitle = (a: CatalogSong, b: CatalogSong) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }) || a.artist.localeCompare(b.artist);
/** Popular songs first (by popularity, then Admin order), then everything else A–Z. */
export const orderCatalog = (songs: CatalogSong[], category: MusicCategoryId): CatalogSong[] => {
  if (category === "all") return [...songs].sort(byTitle);
  const popular = songs.filter((song) => song.popularity >= POPULAR_THRESHOLD).sort((a, b) => b.popularity - a.popularity || a.sort_order - b.sort_order || byTitle(a, b));
  const rest = songs.filter((song) => song.popularity < POPULAR_THRESHOLD).sort(byTitle);
  return [...popular, ...rest];
};

export const filterCatalog = (songs: CatalogSong[], category: MusicCategoryId, query: string) =>
  orderCatalog(songs.filter((song) => inMusicCategory(song, category) && matchesCatalogSearch(song, query)), category);
