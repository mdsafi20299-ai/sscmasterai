import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Check, Search, Sparkles, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";

type VocabularyWord = {
  id: string;
  term: string;
  meaning: string;
  example: string;
  subject: string;
  addedAt: number;
  reviewedAt: number | null;
  reviewCount: number;
  mastered: boolean;
};

const readWords = (key: string): VocabularyWord[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((word): word is VocabularyWord =>
      typeof word === "object" && word !== null &&
      typeof (word as VocabularyWord).id === "string" &&
      typeof (word as VocabularyWord).term === "string" &&
      typeof (word as VocabularyWord).meaning === "string" &&
      typeof (word as VocabularyWord).addedAt === "number",
    );
  } catch {
    return [];
  }
};

const WordMiningPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const storageKey = `ssc-word-mining-v1:${user?.id ?? "device"}`;
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [mode, setMode] = useState<"basic" | "pro">("basic");
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [meaning, setMeaning] = useState("");
  const [example, setExample] = useState("");
  const [subject, setSubject] = useState("");
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    setWords(readWords(storageKey));
    setLoadedKey(storageKey);
  }, [storageKey]);
  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(words)); } catch { /* Keep current session usable if storage is full. */ }
  }, [loadedKey, storageKey, words]);

  const visibleWords = useMemo(() => {
    const search = query.trim().toLowerCase();
    return words.filter((word) => !search || `${word.term} ${word.meaning} ${word.example} ${word.subject}`.toLowerCase().includes(search));
  }, [query, words]);
  const reviewWord = useMemo(() => [...words].sort((a, b) => (a.reviewedAt ?? 0) - (b.reviewedAt ?? 0))[0] ?? null, [words]);
  const masteredCount = words.filter((word) => word.mastered).length;

  const addWord = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!term.trim() || !meaning.trim()) return;
    const word: VocabularyWord = {
      id: crypto.randomUUID(), term: term.trim(), meaning: meaning.trim(), example: example.trim(), subject: subject.trim(),
      addedAt: Date.now(), reviewedAt: null, reviewCount: 0, mastered: false,
    };
    setWords((current) => [word, ...current]);
    setTerm(""); setMeaning(""); setExample(""); setSubject("");
  };

  const review = (mastered: boolean) => {
    if (!reviewWord) return;
    setWords((current) => current.map((word) => word.id === reviewWord.id
      ? { ...word, reviewedAt: Date.now(), reviewCount: word.reviewCount + 1, mastered: mastered || word.mastered }
      : word));
    setShowAnswer(false);
  };

  return (
    <AppLayout wide>
      <header className="header-dark px-5 pt-6 pb-5 flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div>
          <p className="text-[11px] font-semibold text-primary-foreground/70">শব্দভান্ডার</p>
          <h1 className="text-xl font-bold text-primary-foreground">Word Mining</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5 space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3" role="group" aria-label="Word Mining mode">
          <Button type="button" variant={mode === "basic" ? "default" : "outline"} onClick={() => setMode("basic")}><BookOpen className="h-4 w-4" /> Basic</Button>
          <Button type="button" variant={mode === "pro" ? "default" : "outline"} onClick={() => { setMode("pro"); setShowAnswer(false); }}><Sparkles className="h-4 w-4" /> Pro review</Button>
          <span className="ml-auto text-xs text-muted-foreground">{words.length} শব্দ · {masteredCount} আয়ত্ত</span>
        </div>

        {mode === "basic" ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form onSubmit={addWord} className="space-y-3 border-b border-border pb-5 lg:border-b-0 lg:border-r lg:pr-6">
              <h2 className="text-lg font-bold text-foreground">শব্দ যোগ করো</h2>
              <Input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="শব্দ বা phrase" aria-label="শব্দ বা phrase" required />
              <Textarea value={meaning} onChange={(event) => setMeaning(event.target.value)} placeholder="নিজের ভাষায় অর্থ" aria-label="অর্থ" required rows={3} />
              <Input value={example} onChange={(event) => setExample(event.target.value)} placeholder="উদাহরণ বাক্য (ঐচ্ছিক)" aria-label="উদাহরণ বাক্য" />
              <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="বিষয় বা উৎস (ঐচ্ছিক)" aria-label="বিষয় বা উৎস" />
              <Button type="submit" disabled={!term.trim() || !meaning.trim()} className="w-full">আমার শব্দে যোগ করো</Button>
            </form>

            <section className="min-w-0 space-y-3" aria-label="Vocabulary collection">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="সেভ করা শব্দ খুঁজো" className="pl-9" />
              </div>
              {visibleWords.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">এখনও কোনো শব্দ যোগ করা হয়নি।</p> : (
                <div className="divide-y divide-border">
                  {visibleWords.map((word) => (
                    <article key={word.id} className="py-4 first:pt-1">
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-foreground">{word.term}</h3>
                            {word.subject && <span className="text-xs text-muted-foreground">{word.subject}</span>}
                            {word.mastered && <span className="inline-flex items-center gap-1 text-xs text-primary"><Check className="h-3 w-3" /> আয়ত্ত</span>}
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-foreground">{word.meaning}</p>
                          {word.example && <p className="mt-1 text-sm italic text-muted-foreground">{word.example}</p>}
                        </div>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${word.term}`} onClick={() => setWords((current) => current.filter((entry) => entry.id !== word.id))}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <section className="mx-auto w-full max-w-2xl" aria-label="Pro word review">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
              <div><h2 className="text-lg font-bold text-foreground">মনে করে বলো</h2><p className="text-sm text-muted-foreground">{words.length}টি শব্দ</p></div>
              <span className="text-xs text-muted-foreground">{masteredCount}/{words.length} আয়ত্ত</span>
            </div>
            {reviewWord ? (
              <article className="py-8">
                <p className="text-xs font-semibold uppercase text-muted-foreground">{reviewWord.subject || "আমার শব্দভান্ডার"}</p>
                <h3 className="mt-3 break-words text-3xl font-bold text-foreground">{reviewWord.term}</h3>
                {showAnswer ? (
                  <div className="mt-5 space-y-2 border-l-2 border-primary pl-4">
                    <p className="text-base leading-relaxed text-foreground">{reviewWord.meaning}</p>
                    {reviewWord.example && <p className="text-sm italic text-muted-foreground">{reviewWord.example}</p>}
                    <div className="flex flex-wrap gap-2 pt-3">
                      <Button type="button" variant="outline" onClick={() => review(false)}>আবার অনুশীলন</Button>
                      <Button type="button" onClick={() => review(true)}><Check className="h-4 w-4" /> জানতাম</Button>
                    </div>
                  </div>
                ) : <Button type="button" className="mt-5" onClick={() => setShowAnswer(true)}>অর্থ দেখো</Button>}
                <p className="mt-6 text-xs text-muted-foreground">{reviewWord.reviewCount} বার অনুশীলন হয়েছে</p>
              </article>
            ) : <p className="py-14 text-center text-sm text-muted-foreground">অনুশীলনের জন্য কোনো শব্দ নেই।</p>}
          </section>
        )}
      </main>
    </AppLayout>
  );
};

export default WordMiningPage;