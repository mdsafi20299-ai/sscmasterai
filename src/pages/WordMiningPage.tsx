import { useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ADVANCE_WORD_LIST, BASIC_WORD_LIST, GRAMMAR_LIST, USEFUL_WORD_LIST, type WordPair } from "@/data/wordMiningLists";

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
  const [query, setQuery] = useState("");

  const setParam = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });

  const source: WordPair[] = level === "basic" ? BASIC_WORD_LIST : level === "grammar" ? GRAMMAR_LIST : section === "advance" ? ADVANCE_WORD_LIST : USEFUL_WORD_LIST;
  const list = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return term ? source.filter((item) => `${item.word} ${item.meaning}`.toLocaleLowerCase().includes(term)) : source;
  }, [query, source]);

  return (
    <AppLayout>
      <div className="min-h-[100dvh] bg-background px-4 pb-24 pt-5">
        <header className="flex items-center gap-3">
          <Button type="button" size="icon" variant="ghost" aria-label="ফিরে যাও" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
          <h1 className="text-lg font-bold text-foreground">Word Mining</h1>
        </header>

        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Level">
          {LEVELS.map((item) => <Button key={item.key} type="button" variant={level === item.key ? "default" : "outline"} aria-pressed={level === item.key} onClick={() => setParam("level", item.key)} className="rounded-full">{item.label}</Button>)}
        </div>

        {level === "pro" && (
          <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Pro section">
            <Button type="button" size="sm" variant={section === "useful" ? "secondary" : "ghost"} aria-pressed={section === "useful"} onClick={() => setParam("section", "useful")} className="rounded-full">Useful</Button>
            <Button type="button" size="sm" variant={section === "advance" ? "secondary" : "ghost"} aria-pressed={section === "advance"} onClick={() => setParam("section", "advance")} className="rounded-full">Advance</Button>
          </div>
        )}

        <div className="relative mt-4"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="খুঁজো" aria-label="Word খুঁজো" className="pl-9" /></div>

        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card" aria-label="Word list">
          {list.map((item) => (
            <li key={item.word} className="flex items-start justify-between gap-3 px-4 py-3">
              <span className="shrink-0 text-sm font-bold text-foreground">{item.word}</span>
              <span className="text-right text-sm text-muted-foreground">{item.meaning}</span>
            </li>
          ))}
          {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি</li>}
        </ul>
      </div>
    </AppLayout>
  );
};

export default WordMiningPage;
