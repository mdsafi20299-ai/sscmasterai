import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Search } from "lucide-react";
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

type Level = "basic" | "pro" | "grammar";
type ProSection = "useful" | "advance";

const LEVELS: Array<{ key: Level; label: string }> = [
  { key: "basic", label: "Basic" }, { key: "pro", label: "Pro" }, { key: "grammar", label: "Grammar" },
];

const WordMiningPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const level: Level = params.get("level") === "pro" || params.get("level") === "grammar" ? (params.get("level") as Level) : "basic";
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

  const setParam = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });

  useEffect(() => {
    speech.stop(); setQuery(""); setLetter(""); setCategory("all"); setLimit(60);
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

        {!dedicatedGrammarRules && <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Level">
          {LEVELS.map((item) => <Button key={item.key} type="button" variant={level === item.key ? "default" : "outline"} aria-pressed={level === item.key} onClick={() => setParam("level", item.key)} className="rounded-full">{item.label}</Button>)}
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

        {!dedicatedGrammarRules && <div className="relative mt-4"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="খুঁজো" aria-label="Word খুঁজো" className="pl-9" /></div>}

        {speech.status === "error" && <p role="alert" className="mt-3 text-sm text-destructive">উচ্চারণ চালানো যায়নি। আবার চেষ্টা করো।</p>}
        {level === "grammar" ? <GrammarLearning view={grammarView} query={dedicatedGrammarRules ? "" : query} speech={speech} allRules={dedicatedGrammarRules} /> : <>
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
