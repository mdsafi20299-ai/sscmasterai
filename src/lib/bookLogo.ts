/** Deterministic, per-book logo style so no two books in the library share the same logo. */
export type BookLogoPattern = "rings" | "stripes" | "dots" | "waves" | "grid" | "triangles" | "chevrons";
const PATTERNS: BookLogoPattern[] = ["rings", "stripes", "dots", "waves", "grid", "triangles", "chevrons"];
/** Whole cover composition: each book gets its own layout, not just a recolour. */
export type BookLogoLayout = "medallion" | "banner" | "diamond" | "split" | "hexagon" | "frame";
export const LAYOUTS: BookLogoLayout[] = ["medallion", "banner", "diamond", "split", "hexagon", "frame"];
/** One generated cover illustration per textbook title; the id is the asset file name in src/assets/book-covers. */
const ARTWORK_BY_TITLE: Record<string, string> = {
  "English For Today": "english-today", "English Grammar and Composition": "english-grammar",
  "অর্থনীতি": "economics", "আনন্দপাঠ": "anandapath", "আরবি": "arabic", "ইসলাম শিক্ষা": "islam",
  "উচ্চতর গণিত": "higher-math", "কর্ম ও জীবনমুখী শিক্ষা": "life-skills", "কৃষিশিক্ষা": "agriculture",
  "ক্যারিয়ার শিক্ষা": "career", "ক্ষুদ্র নৃগোষ্ঠীর ভাষা ও সংস্কৃতি": "ethnic-culture", "খ্রীষ্টধর্ম শিক্ষা": "christianity",
  "গণিত": "mathematics", "গার্হস্থ্যবিজ্ঞান": "home-science", "চারু ও কারুকলা": "arts-crafts", "চারুপাঠ": "charupath",
  "জীববিজ্ঞান": "biology", "তথ্য ও যোগাযোগ প্রযুক্তি": "ict", "পদার্থবিজ্ঞান": "physics", "পালি": "pali",
  "পৌরনীতি ও নাগরিকতা": "civics", "ফিন্যান্স ও ব্যাংকিং": "finance", "বাংলা ব্যাকরণ ও নির্মিতি": "bangla-grammar",
  "বাংলা ভাষার ব্যাকরণ ও নির্মিতি": "bangla-grammar-ssc", "বাংলা সহপাঠ": "bangla-sahapath", "বাংলা সাহিত্য": "bangla-literature",
  "বাংলাদেশ ও বিশ্বপরিচয়": "bgs", "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা": "history", "বিজ্ঞান": "science",
  "বৌদ্ধধর্ম শিক্ষা": "buddhism", "ব্যবসায় উদ্যোগ": "business", "ভূগোল ও পরিবেশ": "geography", "রসায়ন": "chemistry",
  "শারীরিক শিক্ষা ও স্বাস্থ্য": "physical-education", "শারীরিক শিক্ষা, স্বাস্থ্যবিজ্ঞান ও খেলাধুলা": "sports-health",
  "সংগীত": "music", "সচিত্র আরবি পাঠ": "arabic-picture", "সপ্তবর্ণা": "saptabarna", "সংস্কৃত": "sanskrit",
  "সহজ আরবি পাঠ": "arabic-easy", "সাহিত্য-কণিকা": "sahitya-kanika", "হিন্দুধর্ম শিক্ষা": "hinduism", "হিসাববিজ্ঞান": "accounting",
  "আমার বাংলা বই": "amar-bangla-boi", "প্রাথমিক গণিত": "primary-mathematics", "প্রাথমিক বিজ্ঞান": "primary-science",
  "খ্রিষ্টধর্ম শিক্ষা": "christian-studies", "কুরআন মাজিদ ও তাজভিদ": "quran-tajweed", "আকাইদ ও ফিকহ": "akaid-fiqh",
  "আদদুরুসুল আরাবিয়্যাহ": "ad-durusul-arabiyyah", "আদদুরুসুল আরাবিয়্যাহ ওয়াল কাওয়াইদ": "ad-durusul-qawaid",
  "গার্হস্থ্য বিজ্ঞান": "home-science-dakhil", "আললুগাতুল আরাবিয়্যাতুল ইত্তিসালিয়্যাহ": "arabic-communication",
  "কাওয়াইদুল লুগাতিল আরাবিয়্যাহ": "arabic-grammar-dakhil", "বাংলাদেশ ও বিশ্ব পরিচয়": "bgs-dakhil",
  "হাদিস শরিফ": "hadith-sharif", "ইসলামের ইতিহাস": "islamic-history",
};
// NFC on both sides: titles store য়/ড় in two forms.
const ARTWORK_LOOKUP = new Map(Object.entries(ARTWORK_BY_TITLE).map(([title, id]) => [title.normalize("NFC").toLowerCase(), id]));
export const BOOK_ARTWORK_TITLES = Object.keys(ARTWORK_BY_TITLE);
export const BOOK_ARTWORK_IDS = [...new Set(Object.values(ARTWORK_BY_TITLE))];

/** Fallback for a title added later that has no artwork of its own yet. */
const ARTWORK_RULES: Array<[RegExp, string]> = [
  [/উচ্চতর গণিত|higher math/i, "higher-math"],
  [/গণিত|mathematics|math|algebra|geometry|statistics/i, "mathematics"],
  [/ভূগোল|geography/i, "geography"], [/ইতিহাস|history/i, "history"], [/নাগরিক|civics/i, "civics"],
  [/বিশ্বপরিচ|সমাজ|social/i, "bgs"],
  [/grammar|ব্যাকরণ/i, "bangla-grammar"], [/english/i, "english-today"], [/বাংলা|সাহিত্য|পাঠ|literature/i, "bangla-literature"],
  [/তথ্য|প্রযুক্তি|ict|computer|digital/i, "ict"],
  [/জীব|biology/i, "biology"], [/কৃষি|agriculture/i, "agriculture"], [/স্বাস্থ্য|শারীরিক/i, "physical-education"], [/গার্হস্থ্য/i, "home-science"],
  [/পদার্থ|physics/i, "physics"], [/রসায়ন|chemistry/i, "chemistry"], [/বিজ্ঞান|science/i, "science"],
].map(([pattern, id]) => [new RegExp((pattern as RegExp).source.normalize("NFC"), "i"), id as string]);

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

/** The cover illustration for a book: its own artwork by title, else the closest subject. */
export function bookArtworkId(title: string): string {
  const normalized = title.normalize("NFC").trim();
  return ARTWORK_LOOKUP.get(normalized.toLowerCase())
    ?? ARTWORK_RULES.find(([pattern]) => pattern.test(normalized))?.[1]
    ?? BOOK_ARTWORK_IDS[hashText(normalized) % BOOK_ARTWORK_IDS.length];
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
