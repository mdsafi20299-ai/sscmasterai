import { supabase } from "@/integrations/supabase/client";
import { normalizeLookupWord, type WordLookupResult } from "../../supabase/functions/_shared/word-lookup";

export { normalizeLookupWord, type WordLookupResult } from "../../supabase/functions/_shared/word-lookup";

const RECENT_KEY = "ssc-word-recent-v1";
const MAX_RECENT = 8;
const sessionCache = new Map<string, WordLookupResult>();

/** Newest first, no repeats, at most eight. */
export function addRecentSearch(recent: readonly string[], word: string): string[] {
  return [word, ...recent.filter((item) => item !== word)].slice(0, MAX_RECENT);
}

export function loadRecentSearches(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string").slice(0, MAX_RECENT) : [];
  } catch { return []; }
}

export function saveRecentSearches(recent: readonly string[]) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch { /* Recent searches are a convenience only. */ }
}

/** Looks a word up once per visit; the server keeps its own long-term copy. */
export async function lookupWord(input: string): Promise<WordLookupResult> {
  const word = normalizeLookupWord(input);
  if (!word) throw new Error("invalid_word");
  const cached = sessionCache.get(word);
  if (cached) return cached;
  const { data, error } = await supabase.functions.invoke<{ result?: WordLookupResult }>("word-lookup", { body: { word } });
  if (error || !data?.result) throw new Error("lookup_unavailable");
  sessionCache.set(word, data.result);
  return data.result;
}
