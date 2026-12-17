import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Pin, PinOff, Search, Trash2, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BASIC_WORD_LIST } from "@/data/wordMiningLists";
import { filterVocabulary, loadVocabulary, type VocabularyEntry } from "@/lib/vocabularyCatalog";
import { useVocabularySpeech } from "@/hooks/useVocabularySpeech";
import GrammarLearning from "@/components/learning/GrammarLearning";
import WordAudioButton from "@/components/learning/WordAudioButton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import WordLookupCard from "@/components/learning/WordLookupCard";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { addRecentSearch, loadRecentSearches, lookupWord, normalizeLookupWord, saveRecentSearches, type WordLookupResult } from "@/lib/wordLookup";

type Level = "basic" | "pro" | "grammar" | "saved";
type SavedWord = { id: string; word: string; meaning: string; pinned: boolean };
type ProSection = "useful" | "advance";

const LEVELS: Array<{ key: Level; label: string }> = [
  { key: "basic", label: "Basic" }, { key: "pro", label: "Pro" }, { key: "grammar", label: "Grammar" }, { key: "saved", label: "Saved" },
];

const WordMiningPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const level: Level = params.get("level") === "pro" || params.get("level") === "grammar" || params.get("level") === "saved" ? (params.get("level") as Level) : "basic";
  const section: ProSection = params.get("section") === "advance" ? "advance" : "useful";
  const grammarView = params.get("view") === "rules" ? "rules" : "words";
  const dedicatedGrammarRules = level === "grammar" && grammarView === "rules";
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [category, setCategory] = useState("all");
  const [limit, setLimit] = useState(60);
  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const speech = useVocabularySpeech();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [lookup, setLookup] = useState<{ status: "idle" | "loading" | "done" | "error"; result?: WordLookupResult }>({ status: "idle" });
  const [recent, setRecent] = useState<string[]>(() => loadRecentSearches());
  const savedKey = ["saved-words", user?.id ?? "guest"];
  const savedWords = useQuery({
    queryKey: savedKey,
    enabled: Boolean(user),
    queryFn: async (): Promise<SavedWord[]> => {
      const { data, error } = await supabase.from("saved_words").select("id,word,meaning,pinned").order("pinned", { ascending: false }).order("created_at", { ascending: false }).order("id").limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
  const savedList = savedWords.data ?? [];
  const refreshSaved = () => queryClient.invalidateQueries({ queryKey: savedKey });
  const toggleSave = useMutation({
    mutationFn: async (entry: { word: string; meaning: string }) => {
      const existing = savedList.find((item) => item.word === entry.word);
      const { error } = existing
        ? await supabase.from("saved_words").delete().eq("id", existing.id)
        : await supabase.from("saved_words").insert({ word: entry.word, meaning: entry.meaning.slice(0, 500) });
      if (error) throw error;
    },
    onSettled: refreshSaved,
  });
  const togglePin = useMutation({
    mutationFn: async (entry: SavedWord) => {
      const { error } = await supabase.from("saved_words").update({ pinned: !entry.pinned }).eq("id", entry.id);
      if (error) throw error;
    },
    onSettled: refreshSaved,
  });

  /** Searches any English or Bangla word, also ones that are not in the built-in lists. */
  const runLookup = async (input: string) => {
    const word = normalizeLookupWord(input);
    if (!word) return;
    speech.stop();
    setQuery(word);
    setLookup({ status: "loading" });
    const nextRecent = addRecentSearch(recent, word);
    setRecent(nextRecent); saveRecentSearches(nextRecent);
    try {
      setLookup({ status: "done", result: await lookupWord(word) });
    } catch {
      setLookup({ status: "error" });
    }
  };

  const setParam = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });

  useEffect(() => {
    speech.stop(); setQuery(""); setLetter(""); setCategory("all"); setLimit(60); setLookup({ status: "idle" });
    if (level !== "pro") return;
    const controller = new AbortController();
    setVocabulary([]); setLoading(true); setFailed(false);
    void loadVocabulary(section === "advance" ? "advanced" : "useful", controller.signal).then((rows) => {
      if (!controller.signal.aborted) setVocabulary(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [level, section, retry, speech.stop]);
  useEffect(() => { setLimit(60); }, [query, letter, category]);
  const source = level === "basic" ? BASIC_WORD_LIST : vocabulary;
  const list = useMemo(() => filterVocabulary(source, query, letter, category), [query, source, letter, category]);

  return (
    <AppLayout>
      <div className="min-h-[100dvh] bg-background px-4 pb-24 pt-5">
        <header className="flex items-center gap-3">
          <Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-foreground">{dedicatedGrammarRules ? "English 2nd Paper" : "Word Mining"}</h1>
            {dedicatedGrammarRules && <p className="text-xs text-muted-foreground">All Rules · Step by Step</p>}
          </div>
        </header>

        {!dedicatedGrammarRules && <div className="mt-4 grid grid-cols-4 gap-1.5" role="group" aria-label="Level">
          {LEVELS.map((item) => <Button key={item.key} type="button" variant={level === item.key ? "default" : "outline"} aria-pressed={level === item.key} onClick={() => setParam("level", item.key)} className="rounded-full px-2 text-xs">{item.label}</Button>)}
        </div>}

        {level === "pro" && (
          <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Pro section">
            <Button type="button" size="sm" variant={section === "useful" ? "secondary" : "ghost"} aria-pressed={section === "useful"} onClick={() => setParam("section", "useful")} className="rounded-full">Useful</Button>
            <Button type="button" size="sm" variant={section === "advance" ? "secondary" : "ghost"} aria-pressed={section === "advance"} onClick={() => setParam("section", "advance")} className="rounded-full">Advanced</Button>
          </div>
        )}

        {level === "grammar" && !dedicatedGrammarRules && <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Grammar view">
          <Button variant={grammarView === "words" ? "secondary" : "outline"} aria-pressed={grammarView === "words"} onClick={() => { speech.stop(); setParam("view", "words"); }} className="h-auto min-h-11 whitespace-normal text-xs">Grammar Words</Button>
          <Button variant={grammarView === "rules" ? "secondary" : "outline"} aria-pressed={grammarView === "rules"} onClick={() => { speech.stop(); setParam("view", "rules"); }} className="h-auto min-h-11 whitespace-normal text-xs">Grammar Words & Rules</Button>
        </div>}

        {!dedicatedGrammarRules && <form className="mt-4" role="search" onSubmit={(event) => { event.preventDefault(); void runLookup(query); }}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => { setQuery(event.target.value); if (lookup.status !== "idle") setLookup({ status: "idle" }); }} placeholder="Search any English or Bangla word..." aria-label="Word খুঁজো" maxLength={60} enterKeyHint="search" className="pl-9 pr-10" />
            {query && <Button type="button" size="icon" variant="ghost" aria-label="Search মুছে ফেলো" onClick={() => { setQuery(""); setLookup({ status: "idle" }); }} className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"><X className="h-4 w-4" /></Button>}
          </div>
          {normalizeLookupWord(query) && lookup.status === "idle" && <Button type="submit" variant="secondary" className="mt-2 h-auto min-h-10 w-full whitespace-normal break-words text-sm">“{query.trim()}” — পুরো অর্থ, উচ্চারণ ও ব্যবহার খুঁজো</Button>}
          {!query && recent.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Recent searches">
            <span className="text-[11px] text-muted-foreground">সাম্প্রতিক:</span>
            {recent.map((word) => <Button key={word} type="button" size="sm" variant="outline" className="h-7 rounded-full px-2.5 text-xs" onClick={() => void runLookup(word)}>{word}</Button>)}
          </div>}
        </form>}
        {lookup.status === "loading" && <div role="status" className="mt-5 flex items-center justify-center gap-2 text-sm text-primary"><Loader2 className="h-5 w-5 animate-spin" />শব্দটি খোঁজা হচ্ছে…</div>}
        {lookup.status === "error" && <div role="alert" className="mt-4 text-sm text-destructive">শব্দটি এখন খোঁজা যায়নি। <Button type="button" variant="outline" size="sm" onClick={() => void runLookup(query)}>আবার চেষ্টা করো</Button></div>}
        {lookup.status === "done" && lookup.result && <WordLookupCard result={lookup.result} saved={savedList.some((item) => item.word === lookup.result!.word)} saving={toggleSave.isPending}
          onToggleSave={() => toggleSave.mutate({ word: lookup.result!.word, meaning: lookup.result!.bengaliMeaning || lookup.result!.englishDefinition })}
          onSearch={(word) => void runLookup(word)}
          onSpeak={() => void speech.play(`lookup:${lookup.result!.word}`, lookup.result!.word, lookup.result!.bengaliMeaning)} />}
        {toggleSave.isError && <p role="alert" className="mt-2 text-sm text-destructive">শব্দটি সংরক্ষণ করা যায়নি। আবার চেষ্টা করো।</p>}

        {speech.status === "error" && <p role="alert" className="mt-3 text-sm text-destructive">উচ্চারণ চালানো যায়নি। আবার চেষ্টা করো।</p>}
        {level === "saved" ? <section className="mt-4" aria-label="Saved words">
          {savedWords.isLoading ? <div role="status" className="flex justify-center py-6 text-primary"><Loader2 className="h-6 w-6 animate-spin" /><span className="sr-only">সংরক্ষিত শব্দ লোড হচ্ছে</span></div>
            : savedWords.isError ? <p role="alert" className="text-sm text-destructive">সংরক্ষিত শব্দ লোড হয়নি।</p>
            : savedList.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">এখনো কোনো শব্দ সংরক্ষণ করোনি। উপরে শব্দ খুঁজে Save চাপো।</p>
            : <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {savedList.filter((item) => !query.trim() || `${item.word} ${item.meaning}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map((item) => <li key={item.id} className="flex items-center gap-1 px-2 py-2">
                <Button type="button" variant="ghost" className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-2 py-1 text-left" onClick={() => void runLookup(item.word)}>
                  <span className="min-w-0"><span className="block break-words text-sm font-bold text-foreground">{item.word}</span><span className="block break-words text-xs text-muted-foreground">{item.meaning}</span></span>
                </Button>
                <Button type="button" size="icon" variant={item.pinned ? "secondary" : "ghost"} aria-pressed={item.pinned} aria-label={item.pinned ? `${item.word} আনপিন করো` : `${item.word} পিন করো`} onClick={() => togglePin.mutate(item)}>{item.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}</Button>
                <Button type="button" size="icon" variant="ghost" aria-label={`${item.word} মুছে ফেলো`} onClick={() => toggleSave.mutate({ word: item.word, meaning: item.meaning })}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </li>)}
            </ul>}
        </section> : level === "grammar" ? <GrammarLearning view={grammarView} query={dedicatedGrammarRules ? "" : query} speech={speech} allRules={dedicatedGrammarRules} /> : <>
          <div className="mt-3 flex gap-2">
            <Select value={letter || "all"} onValueChange={(value) => setLetter(value === "all" ? "" : value)}><SelectTrigger className="w-28" aria-label="বর্ণ নির্বাচন"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">A–Z সব</SelectItem>{"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select>
            {level === "pro" && <Select value={category} onValueChange={setCategory}><SelectTrigger className="min-w-0 flex-1" aria-label="বিভাগ নির্বাচন"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">সব বিভাগ</SelectItem><SelectItem value="general">General</SelectItem><SelectItem value="academic">Academic</SelectItem><SelectItem value="verbs">Verbs</SelectItem></SelectContent></Select>}
          </div>
          {loading ? <div role="status" className="mt-8 flex justify-center text-primary"><Loader2 className="h-6 w-6 animate-spin" /><span className="sr-only">শব্দ লোড হচ্ছে</span></div> : failed ? <div role="alert" className="mt-5 text-sm text-destructive">শব্দ লোড হয়নি। <Button variant="outline" onClick={() => setRetry(retry+1)}>আবার চেষ্টা করো</Button></div> : <>
            <p className="mt-3 text-xs text-muted-foreground">{list.length.toLocaleString("bn-BD")} শব্দ</p>
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card" aria-label="Word list">
              {list.slice(0,limit).map((item) => <li key={item.word} className="flex items-start gap-2 px-2 py-3">
                <WordAudioButton id={item.word} word={item.word} meaning={item.meaning} speech={speech} />
                <span className="min-w-0 flex-1 break-words pt-2 text-sm font-bold text-foreground">{item.word}</span>
                <span className="w-1/2 break-words pt-2 text-right text-sm text-muted-foreground">{item.meaning}</span>
              </li>)}
              {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি</li>}
            </ul>
            {list.length > limit && <Button variant="outline" className="mt-4 w-full" onClick={() => setLimit(limit+60)}>আরও দেখো</Button>}
            {level === "pro" && <a className="mt-4 block text-xs text-muted-foreground underline" href="/vocabulary/sources/ATTRIBUTION.txt" target="_blank" rel="noreferrer">অভিধানের উৎস ও লাইসেন্স</a>}
          </>}
        </>}
      </div>
    </AppLayout>
  );
};

export default WordMiningPage;
