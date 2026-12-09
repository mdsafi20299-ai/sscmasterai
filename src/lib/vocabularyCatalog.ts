export type VocabularyEntry = { word: string; meaning: string; frequency: number; rank: number; category: "academic" | "verbs" | "general" };
export type VocabularyCollection = "useful" | "advanced";
const cache = new Map<VocabularyCollection, VocabularyEntry[]>();
export async function loadVocabulary(collection: VocabularyCollection, signal?: AbortSignal): Promise<VocabularyEntry[]> {
  const cached = cache.get(collection);
  if (cached) return cached;
  const response = await fetch(`/vocabulary/${collection}.json`, { signal });
  if (!response.ok) throw new Error("vocabulary_unavailable");
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || !rows.every((row) => typeof row?.word === "string" && typeof row?.meaning === "string" && row.meaning.length > 0)) throw new Error("vocabulary_invalid");
  const entries = rows as VocabularyEntry[];
  cache.set(collection, entries);
  return entries;
}
export function filterVocabulary<T extends { word: string; meaning: string; category?: string }>(rows: T[], query: string, letter: string, category: string): T[] {
  const term = query.trim().toLocaleLowerCase();
  return rows.filter((row) => (!term || `${row.word} ${row.meaning}`.toLocaleLowerCase().includes(term)) && (!letter || row.word.toLocaleUpperCase().startsWith(letter)) && (category === "all" || row.category === category));
}
