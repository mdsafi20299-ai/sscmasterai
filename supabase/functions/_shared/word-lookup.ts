/** Shared Word Mining lookup rules: what counts as a searchable word and how a result is labelled. */
export const MAX_LOOKUP_LENGTH = 60;

export type WordLookupResult = {
  word: string;
  /** "dictionary": found in the dictionary source. "ai": explained by AI only, not a confirmed dictionary entry. */
  kind: "dictionary" | "ai" | "not_found";
  wordType: "common" | "proper_noun" | "technical" | "unknown";
  bengaliMeaning: string;
  englishDefinition: string;
  partOfSpeech: string;
  ipa: string;
  audioUrl: string;
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  forms: Array<{ label: string; value: string }>;
  easyBn: string;
  easyEn: string;
  suggestions: string[];
};

/** Cleans a search into one word or short phrase; null when there is nothing to look up. */
export function normalizeLookupWord(input: string): string | null {
  const clean = input.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
  if (!clean || clean.length > MAX_LOOKUP_LENGTH) return null;
  if (!/\p{L}/u.test(clean)) return null;
  if (/[<>{}\[\]\\`$=;"]|https?:/iu.test(clean)) return null;
  return clean.split(" ").length <= 4 ? clean : null;
}

/** Only plain English words go to the English dictionary source. */
export function isEnglishDictionaryWord(word: string): boolean {
  return /^[a-z][a-z'-]*( [a-z][a-z'-]*)?$/.test(word);
}

const texts = (value: unknown, limit: number, max = 160): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter((item) => item && item.length <= max))].slice(0, limit) : [];
const text = (value: unknown, max = 400): string => typeof value === "string" ? value.trim().slice(0, max) : "";

export type DictionaryFacts = Pick<WordLookupResult, "englishDefinition" | "partOfSpeech" | "ipa" | "audioUrl" | "examples" | "synonyms" | "antonyms">;

/** Reads the first entry of a Free Dictionary API response; null when the payload is not an entry list. */
export function parseDictionaryEntry(payload: unknown): DictionaryFacts | null {
  const entry = Array.isArray(payload) ? payload[0] : null;
  if (typeof entry !== "object" || entry === null) return null;
  const record = entry as Record<string, unknown>;
  const phonetics = Array.isArray(record.phonetics) ? record.phonetics.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null) : [];
  const meanings = Array.isArray(record.meanings) ? record.meanings.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null) : [];
  const definitionsOf = (meaning: Record<string, unknown>) => Array.isArray(meaning.definitions) ? meaning.definitions.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null) : [];
  // The main sense is the part of speech with the most definitions (for "beautiful": the adjective, not the rare noun).
  const primary = [...meanings].sort((a, b) => definitionsOf(b).length - definitionsOf(a).length)[0];
  const definitions = primary ? definitionsOf(primary) : [];
  const englishDefinition = text(definitions[0]?.definition);
  if (!englishDefinition) return null;
  const audio = text(phonetics.find((item) => text(item.audio).startsWith("https://"))?.audio, 300);
  return {
    englishDefinition,
    partOfSpeech: text(primary?.partOfSpeech, 30),
    ipa: text(record.phonetic, 60) || text(phonetics.find((item) => text(item.text))?.text, 60),
    audioUrl: audio,
    examples: texts(definitions.map((item) => item.example), 2, 220),
    // Only the main sense's own lists: the source's merged lists mix in slang from unrelated senses.
    synonyms: texts(definitions[0]?.synonyms, 6, 40),
    antonyms: texts(definitions[0]?.antonyms, 6, 40),
  };
}

/** Reads the AI's JSON explanation defensively; null when it is not usable. */
export function parseAiExplanation(raw: string): Partial<WordLookupResult> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let data: unknown;
  try { data = JSON.parse(raw.slice(start, end + 1)); } catch { return null; }
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  const wordType = record.wordType === "proper_noun" || record.wordType === "technical" || record.wordType === "unknown" ? record.wordType : "common";
  const forms = Array.isArray(record.forms)
    ? record.forms.flatMap((item) => typeof item === "object" && item !== null && text((item as Record<string, unknown>).label, 40) && text((item as Record<string, unknown>).value, 60)
      ? [{ label: text((item as Record<string, unknown>).label, 40), value: text((item as Record<string, unknown>).value, 60) }] : []).slice(0, 6)
    : [];
  return {
    wordType,
    bengaliMeaning: text(record.bengaliMeaning, 200),
    englishDefinition: text(record.englishDefinition),
    partOfSpeech: text(record.partOfSpeech, 60),
    examples: texts(record.examples, 3, 260),
    synonyms: texts(record.synonyms, 8, 40),
    antonyms: texts(record.antonyms, 8, 40),
    forms,
    easyBn: text(record.easyBn, 500),
    easyEn: text(record.easyEn, 500),
    suggestions: texts(record.suggestions, 5, 40),
  };
}

/** The dictionary's definition, pronunciation and examples win over AI text; meaning, forms and class-appropriate synonyms/antonyms come from AI. */
export function mergeLookup(word: string, dictionary: DictionaryFacts | null, ai: Partial<WordLookupResult> | null): WordLookupResult {
  const unknown = !dictionary && (!ai || ai.wordType === "unknown" || !(ai.bengaliMeaning || ai.englishDefinition));
  return {
    word,
    kind: dictionary ? "dictionary" : unknown ? "not_found" : "ai",
    wordType: ai?.wordType ?? (dictionary ? "common" : "unknown"),
    bengaliMeaning: unknown ? "" : ai?.bengaliMeaning ?? "",
    englishDefinition: dictionary?.englishDefinition || (unknown ? "" : ai?.englishDefinition ?? ""),
    partOfSpeech: dictionary?.partOfSpeech || ai?.partOfSpeech || "",
    ipa: dictionary?.ipa ?? "",
    audioUrl: dictionary?.audioUrl ?? "",
    examples: dictionary?.examples.length ? dictionary.examples : unknown ? [] : ai?.examples ?? [],
    synonyms: unknown ? [] : ai?.synonyms?.length ? ai.synonyms : dictionary?.synonyms ?? [],
    antonyms: unknown ? [] : ai?.antonyms?.length ? ai.antonyms : dictionary?.antonyms ?? [],
    forms: unknown ? [] : ai?.forms ?? [],
    easyBn: unknown ? "" : ai?.easyBn ?? "",
    easyEn: unknown ? "" : ai?.easyEn ?? "",
    suggestions: ai?.suggestions ?? [],
  };
}
