/** Deterministic, per-book logo style so no two books in the library share the same logo. */
export type BookLogoPattern = "rings" | "stripes" | "dots" | "waves" | "grid" | "triangles" | "chevrons";
const PATTERNS: BookLogoPattern[] = ["rings", "stripes", "dots", "waves", "grid", "triangles", "chevrons"];
/** Whole cover composition: each book gets its own layout, not just a recolour. */
export type BookLogoLayout = "medallion" | "banner" | "diamond" | "split" | "hexagon" | "frame";
export const LAYOUTS: BookLogoLayout[] = ["medallion", "banner", "diamond", "split", "hexagon", "frame"];
export type BookArtworkTheme = "science" | "mathematics" | "language" | "geography" | "technology" | "life-science";
const ARTWORK_THEMES: BookArtworkTheme[] = ["science", "mathematics", "language", "geography", "technology", "life-science"];

const ARTWORK_RULES: Array<[RegExp, BookArtworkTheme]> = [
  [/গণিত|higher math|mathematics|math|algebra|geometry|statistics/i, "mathematics"],
  [/ভূগোল|ইতিহাস|বিশ্বপরিচ|নাগরিক|সমাজ|geography|history|civics|social/i, "geography"],
  [/english|বাংলা|সাহিত্য|পাঠ|ব্যাকরণ|grammar|literature/i, "language"],
  [/তথ্য|প্রযুক্তি|ict|computer|digital/i, "technology"],
  [/জীব|biology|কৃষি|agriculture|স্বাস্থ্য|গার্হস্থ্য/i, "life-science"],
  [/বিজ্ঞান|physics|chemistry|রসায়ন|পদার্থ|science/i, "science"],
];

const SYMBOLS: Array<[RegExp, string]> = [
  [/English/i, "Aa"], [/উচ্চতর গণিত|Higher/i, "∫"], [/গণিত|Math/i, "π"], [/পদার্থ|Physics/i, "⚛"],
  [/রসায়ন|Chemistry/i, "⚗"], [/জীব|Biology/i, "❦"], [/প্রযুক্তি|ICT|তথ্য/i, "</>"], [/ইসলাম/, "☪"], [/হিন্দু/, "ॐ"], [/বৌদ্ধ/, "☸"], [/খ্রিষ্ট|খ্রীষ্ট/, "✝"],
  [/হিসাব|ফিন্যান্স|ব্যবসা|Business|Account/i, "৳"], [/গার্হস্থ্য/, "⌂"], [/শারীরিক|স্বাস্থ্য/, "♥"],
  [/ইতিহাস|বিশ্বপরিচ|ভূগোল|নাগরিক|সামাজিক/, "🌐"], [/বিজ্ঞান|Science/i, "🔬"], [/কৃষি/, "🌾"], [/ব্যবসা|হিসাব|ফিন্যান্স|Business|Account/i, "৳"],
  [/শিল্প|চারু|Arts/i, "✎"], [/স্বাস্থ্য|শারীরিক/, "♥"], [/ক্যারিয়ার|কর্ম/, "★"], [/ব্যাকরণ|Grammar/i, "অ"], [/বাংলা|সাহিত্য|পাঠ|সপ্তবর্ণা/, "অ"],
];

export function hashText(text: string): number {
  let hash = 2166136261;
  for (const char of text) { hash ^= char.codePointAt(0) ?? 0; hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

/** Selects a matching generated illustration for a book while keeping the logo deterministic. */
export function bookArtworkTheme(title: string): BookArtworkTheme {
  const normalized = title.normalize("NFC");
  return ARTWORK_RULES.find(([pattern]) => pattern.test(normalized))?.[1]
    ?? ARTWORK_THEMES[hashText(normalized) % ARTWORK_THEMES.length];
}

export function bookLogoStyle(title: string, studentClass: number | string | null | undefined) {
  const key = `${studentClass ?? ""}::${title.trim()}`;
  const hash = hashText(key);
  const hue = hash % 360;
  return {
    hue,
    accentHue: (hue + 40 + (hash >> 9) % 120) % 360,
    pattern: PATTERNS[(hash >> 3) % PATTERNS.length],
    layout: LAYOUTS[(hash >> 17) % LAYOUTS.length],
    tilt: ((hash >> 12) % 21) - 10,
    // NFC: titles store য়/ড় in two forms; the patterns above use the decomposed one.
    symbol: SYMBOLS.find(([pattern]) => pattern.test(title.normalize("NFC")))?.[1] ?? title.trim().slice(0, 1),
  };
}
