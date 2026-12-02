import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Bookmark, BookOpen, Check, GraduationCap, ListChecks, Search, Sparkles, Trash2, Volume2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { BASIC_WORDS, PRO_WORDS, type WordMiningRecord } from "@/data/wordMiningWords";
import { WORD_MINING_VERBS, type WordMiningVerb } from "@/data/wordMiningVerbs";
import { ENGLISH_TENSES, GRAMMAR_LEVELS, GRAMMAR_TOPICS, isMeaningAnswerCorrect } from "@/lib/wordMining";
import { supabase } from "@/integrations/supabase/client";
import { getActiveModel } from "@/data/aiModels";

type UserWord = {
  id: string;
  term: string;
  pronunciation: string;
  meaning: string;
  example: string;
  translation: string;
  subject: string;
  addedAt: number;
  reviewedAt: number | null;
  reviewCount: number;
  mastered: boolean;
};

type GrammarEntry = {
  id: string;
  term: string;
  pronunciation: string;
  meaning: string;
  partOfSpeech: string;
  explanation: string;
  forms: [string, string, string, string, string, string];
  addedAt: number;
};

type WordMiningStore = {
  customWords: UserWord[];
  savedIds: string[];
  grammarEntries: GrammarEntry[];
  correct: number;
  incorrect: number;
  recentLookups: string[];
  completedGrammarTopics: string[];
};

type WordLevel = "basic" | "pro" | "grammar";
type StudyMode = "learn" | "ai-learn" | "ai-practice" | "self-practice" | "workspace";

const emptyStore: WordMiningStore = { customWords: [], savedIds: [], grammarEntries: [], correct: 0, incorrect: 0, recentLookups: [], completedGrammarTopics: [] };
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isUserWord = (value: unknown): value is UserWord => isRecord(value) && typeof value.id === "string" && typeof value.term === "string" && typeof value.meaning === "string" && typeof value.addedAt === "number";
const isGrammarEntry = (value: unknown): value is GrammarEntry => isRecord(value) && typeof value.id === "string" && typeof value.term === "string" && typeof value.meaning === "string" && Array.isArray(value.forms) && value.forms.length === 6 && value.forms.every((form) => typeof form === "string");

const readStore = (key: string): WordMiningStore => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(saved)) {
      const legacyWords = saved.filter(isRecord).filter((word) => typeof word.id === "string" && typeof word.term === "string" && typeof word.meaning === "string").map((word) => ({
        id: String(word.id), term: String(word.term), pronunciation: typeof word.pronunciation === "string" ? word.pronunciation : "",
        meaning: String(word.meaning), example: typeof word.example === "string" ? word.example : "", translation: typeof word.translation === "string" ? word.translation : "",
        subject: typeof word.subject === "string" ? word.subject : "আমার শব্দভান্ডার", addedAt: typeof word.addedAt === "number" ? word.addedAt : Date.now(),
        reviewedAt: typeof word.reviewedAt === "number" ? word.reviewedAt : null, reviewCount: typeof word.reviewCount === "number" ? word.reviewCount : 0, mastered: word.mastered === true,
      }));
      return { ...emptyStore, customWords: legacyWords };
    }
    if (!isRecord(saved)) return emptyStore;
    return {
      customWords: Array.isArray(saved.customWords) ? saved.customWords.filter(isUserWord) : [],
      savedIds: Array.isArray(saved.savedIds) ? saved.savedIds.filter((id): id is string => typeof id === "string") : [],
      grammarEntries: Array.isArray(saved.grammarEntries) ? saved.grammarEntries.filter(isGrammarEntry) : [],
      correct: typeof saved.correct === "number" && saved.correct >= 0 ? saved.correct : 0,
      incorrect: typeof saved.incorrect === "number" && saved.incorrect >= 0 ? saved.incorrect : 0,
      recentLookups: Array.isArray(saved.recentLookups) ? [...new Set(saved.recentLookups.filter((term): term is string => typeof term === "string"))].slice(0, 8) : [],
      completedGrammarTopics: Array.isArray(saved.completedGrammarTopics) ? [...new Set(saved.completedGrammarTopics.filter((topic): topic is string => typeof topic === "string" && (GRAMMAR_TOPICS.some((known) => known === topic) || ENGLISH_TENSES.some((tense) => tense.name === topic))))] : [],
    };
  } catch {
    return emptyStore;
  }
};

const playPronunciation = (word: string) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
};

const WordMiningPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const storageKey = `ssc-word-mining-v1:${user?.id ?? "device"}`;
  const [store, setStore] = useState<WordMiningStore>(emptyStore);
  const [loadedKey, setLoadedKey] = useState("");
  const [level, setLevel] = useState<WordLevel>("basic");
  const [mode, setMode] = useState<StudyMode>("learn");
  const [query, setQuery] = useState("");
  const [proTier, setProTier] = useState<"useful" | "advanced">("useful");
  const [verbQuery, setVerbQuery] = useState("");
  const [verbLimit, setVerbLimit] = useState(30);
  const [lookupWord, setLookupWord] = useState("");
  const [lookupResult, setLookupResult] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [category, setCategory] = useState("All");
  const [customTerm, setCustomTerm] = useState("");
  const [customPronunciation, setCustomPronunciation] = useState("");
  const [customMeaning, setCustomMeaning] = useState("");
  const [customExample, setCustomExample] = useState("");
  const [customTranslation, setCustomTranslation] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [grammarTerm, setGrammarTerm] = useState("");
  const [grammarPronunciation, setGrammarPronunciation] = useState("");
  const [grammarMeaning, setGrammarMeaning] = useState("");
  const [grammarPartOfSpeech, setGrammarPartOfSpeech] = useState("");
  const [grammarExplanation, setGrammarExplanation] = useState("");
  const [grammarForms, setGrammarForms] = useState<[string, string, string, string, string, string]>(["", "", "", "", "", ""]);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceFeedback, setPracticeFeedback] = useState<"correct" | "incorrect" | null>(null);

  useEffect(() => {
    setLoadedKey("");
    setStore(readStore(storageKey));
    setLoadedKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(store)); } catch { /* Keep this study session usable if device storage is full. */ }
  }, [loadedKey, storageKey, store]);

  const bank = level === "basic" ? BASIC_WORDS : PRO_WORDS;
  const tierWords = level === "pro" ? PRO_WORDS.filter((word) => (word.tier ?? "advanced") === proTier) : bank;
  const categories = useMemo(() => ["All", ...new Set(tierWords.map((word) => word.category))].sort((a, b) => a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b)), [tierWords]);
  const visibleWords = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return tierWords.filter((word) => (category === "All" || word.category === category) && (!search || `${word.term} ${word.pronunciation} ${word.meaning} ${word.example} ${word.translation} ${word.category} ${word.synonyms.join(" ")} ${word.antonyms.join(" ")}`.toLocaleLowerCase().includes(search)))
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [tierWords, category, query]);

  const practiceWords = useMemo<Array<WordMiningRecord | UserWord | GrammarEntry | WordMiningVerb>>(() => {
    if (level === "grammar") return [...WORD_MINING_VERBS, ...store.grammarEntries];
    return [...bank, ...store.customWords];
  }, [bank, level, store.customWords, store.grammarEntries]);
  const practiceWord = practiceWords.length ? practiceWords[practiceIndex % practiceWords.length] : null;
  const practiceTerm = practiceWord ? ("term" in practiceWord ? practiceWord.term : practiceWord.forms[0]) : "";
  const practicePronunciation = practiceWord && "pronunciation" in practiceWord && typeof practiceWord.pronunciation === "string" ? practiceWord.pronunciation : "";
  const practiceExample = practiceWord && "example" in practiceWord && typeof practiceWord.example === "string" ? practiceWord.example : "";
  const filteredVerbs = useMemo(() => {
    const term = verbQuery.trim().toLocaleLowerCase();
    return WORD_MINING_VERBS.filter((verb) => !term || `${verb.forms.join(" ")} ${verb.meaning} ${verb.pronunciation}`.toLocaleLowerCase().includes(term));
  }, [verbQuery]);
  const savedWords = useMemo(() => {
    const allWords = [...BASIC_WORDS, ...PRO_WORDS];
    return [
      ...allWords.filter((word) => store.savedIds.includes(word.id)),
      ...store.customWords,
    ];
  }, [store.customWords, store.savedIds]);

  const addUserWord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customTerm.trim() || !customMeaning.trim()) return;
    const entry: UserWord = {
      id: crypto.randomUUID(), term: customTerm.trim(), pronunciation: customPronunciation.trim(), meaning: customMeaning.trim(),
      example: customExample.trim(), translation: customTranslation.trim(), subject: customSubject.trim() || "আমার শব্দভান্ডার",
      addedAt: Date.now(), reviewedAt: null, reviewCount: 0, mastered: false,
    };
    setStore((current) => ({ ...current, customWords: [entry, ...current.customWords] }));
    setCustomTerm(""); setCustomPronunciation(""); setCustomMeaning(""); setCustomExample(""); setCustomTranslation(""); setCustomSubject("");
  };

  const lookupDictionaryWord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const word = lookupWord.trim();
    if (!word || lookupLoading) return;
    setLookupLoading(true);
    setLookupResult("");
    setStore((current) => ({
      ...current,
      recentLookups: [word, ...current.recentLookups.filter((entry) => entry.toLocaleLowerCase() !== word.toLocaleLowerCase())].slice(0, 8),
    }));

    const knownWord = [...BASIC_WORDS, ...PRO_WORDS].find((entry) => entry.term.toLocaleLowerCase() === word.toLocaleLowerCase());
    if (knownWord) {
      setLookupResult(`SSC Master AI vocabulary entry\n${knownWord.term}\nবাংলা অর্থ: ${knownWord.meaning}\nবাংলা উচ্চারণ: ${knownWord.pronunciation}\nPart of Speech: ${knownWord.partOfSpeech}\nExample: ${knownWord.example}\nবাংলা অনুবাদ: ${knownWord.translation}${knownWord.synonyms.length ? `\nSynonyms: ${knownWord.synonyms.join(", ")}` : ""}${knownWord.antonyms.length ? `\nAntonyms: ${knownWord.antonyms.join(", ")}` : ""}`);
      setLookupLoading(false);
      return;
    }

    const prompt = `SSC শিক্ষার্থীর জন্য ইংরেজি শব্দ “${word}” শেখাও। বাংলা অর্থ, বাংলা হরফে উচ্চারণ, সহজ English definition, part of speech, একটি natural example sentence ও বাংলা অনুবাদ, synonyms এবং antonyms দাও। এটি যাচাইকৃত dictionary নয়—অর্থ বা উচ্চারণ অনিশ্চিত হলে তা স্পষ্ট করে বলো, কোনো dictionary source বা citation বানিও না। উত্তরটি AI-generated learning aid হিসেবে দাও।`;
    try {
      const { data, error } = await supabase.functions.invoke<unknown>("chat", {
        body: { mode: "ask", aiModel: getActiveModel().id, messages: [{ role: "user", content: prompt }], message: prompt, requestId: crypto.randomUUID(), jsonResponse: true },
      });
      if (error) throw error;
      const result = typeof data === "string" ? data : isRecord(data) && typeof data.content === "string" ? data.content : "";
      if (!result.trim()) throw new Error("empty_dictionary_response");
      setLookupResult(result);
    } catch {
      setLookupResult("শব্দের অর্থ এখন পাওয়া যায়নি। পরে আবার চেষ্টা করো; AI-এর তৈরি অর্থ ব্যবহার করার আগে পাঠ্যবই বা নির্ভরযোগ্য dictionary-তে মিলিয়ে নাও।");
      toast({ title: "শব্দের অর্থ আনা যায়নি", variant: "destructive" });
    } finally {
      setLookupLoading(false);
    }
  };

  const openGrammarTopic = (topic: string, practice: boolean) => {
    const prompt = practice
      ? `SSC English Grammar practice: ${topic} থেকে একটি করে অনুশীলনী দাও। একবারে একটি প্রশ্ন করো, আগে উত্তর দেখিও না, ব্যবহারকারীর উত্তর পাওয়ার পর নিয়মটি বাংলায় বুঝিয়ে দাও। প্রশ্নগুলো AI-generated practice, কোনো বিগত বোর্ড প্রশ্ন বলে দাবি কোরো না.`
      : `SSC শিক্ষার্থীর জন্য English Grammar topic “${topic}” বাংলায় শেখাও: নিয়ম, ছোট ব্যাখ্যা, উদাহরণ, সাধারণ ভুল এবং শেষে একটি নিজে চেষ্টা করার প্রশ্ন দাও। পাঠ্যবইয়ের হুবহু উদ্ধৃতি বা বিগত বোর্ড প্রশ্ন দাবি কোরো না; অনিশ্চিত হলে বলো.`;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(prompt)}`);
  };

  const toggleGrammarComplete = (topic: string) => {
    setStore((current) => ({
      ...current,
      completedGrammarTopics: current.completedGrammarTopics.includes(topic)
        ? current.completedGrammarTopics.filter((item) => item !== topic)
        : [...current.completedGrammarTopics, topic],
    }));
  };

  const addGrammarEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!grammarTerm.trim() || !grammarMeaning.trim()) return;
    const entry: GrammarEntry = {
      id: crypto.randomUUID(), term: grammarTerm.trim(), pronunciation: grammarPronunciation.trim(), meaning: grammarMeaning.trim(),
      partOfSpeech: grammarPartOfSpeech.trim(), explanation: grammarExplanation.trim(), forms: grammarForms, addedAt: Date.now(),
    };
    setStore((current) => ({ ...current, grammarEntries: [entry, ...current.grammarEntries] }));
    setGrammarTerm(""); setGrammarPronunciation(""); setGrammarMeaning(""); setGrammarPartOfSpeech(""); setGrammarExplanation(""); setGrammarForms(["", "", "", "", "", ""]);
  };

  const toggleSaved = (word: WordMiningRecord) => {
    setStore((current) => ({ ...current, savedIds: current.savedIds.includes(word.id) ? current.savedIds.filter((id) => id !== word.id) : [...current.savedIds, word.id] }));
  };

  const openAi = (kind: "learn" | "practice", word: WordMiningRecord | UserWord) => {
    const prompt = kind === "learn"
      ? `Word Mining: ${word.term}. Explain its Bengali meaning, pronunciation, part of speech, one clear example, and how to use it for an SSC student.`
      : `Word Mining practice: Create a short Bengali-guided vocabulary practice question for the English word “${word.term}”, without revealing the answer first.`;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(prompt)}`);
  };

  const submitPractice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!practiceWord || !practiceAnswer.trim() || practiceFeedback) return;
    const correct = isMeaningAnswerCorrect(practiceAnswer, practiceWord.meaning);
    setPracticeFeedback(correct ? "correct" : "incorrect");
    setStore((current) => ({ ...current, correct: current.correct + Number(correct), incorrect: current.incorrect + Number(!correct) }));
    if ("reviewCount" in practiceWord) {
      setStore((current) => ({ ...current, customWords: current.customWords.map((word) => word.id === practiceWord.id ? { ...word, reviewedAt: Date.now(), reviewCount: word.reviewCount + 1, mastered: correct || word.mastered } : word) }));
    }
  };

  const nextPractice = () => {
    setPracticeIndex((index) => index + 1);
    setPracticeAnswer("");
    setPracticeFeedback(null);
  };

  const saveModes: Array<{ id: StudyMode; label: string; icon: typeof BookOpen }> = [
    { id: "ai-learn", label: "AI দিয়ে শিখো", icon: Sparkles },
    { id: "ai-practice", label: "AI দিয়ে Practice", icon: GraduationCap },
    { id: "self-practice", label: "নিজে Practice", icon: ListChecks },
    { id: "workspace", label: "নিজের Vocabulary Workspace", icon: Bookmark },
  ];

  const renderWordCard = (word: WordMiningRecord) => {
    const saved = store.savedIds.includes(word.id);
    return (
      <article key={word.id} className="border-b border-border py-4 first:pt-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-bold text-foreground">{word.term}</h3><span className="text-xs text-muted-foreground">{word.partOfSpeech} · {word.category}</span></div>
            <p className="mt-1 text-xs text-muted-foreground">উচ্চারণ: {word.pronunciation}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{word.meaning}</p>
            <p className="mt-2 text-sm italic text-muted-foreground">{word.example}</p>
            <p className="mt-1 text-sm text-muted-foreground">{word.translation}</p>
            {(word.synonyms.length > 0 || word.antonyms.length > 0) && <p className="mt-2 text-xs text-muted-foreground">{word.synonyms.length > 0 && `Synonyms: ${word.synonyms.join(", ")}`}{word.synonyms.length > 0 && word.antonyms.length > 0 ? " · " : ""}{word.antonyms.length > 0 && `Antonyms: ${word.antonyms.join(", ")}`}</p>}
            {mode.startsWith("ai-") && <div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => openAi("learn", word)}>AI দিয়ে শিখো</Button><Button type="button" size="sm" variant="outline" onClick={() => openAi("practice", word)}>AI Practice</Button></div>}
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label={`শব্দের উচ্চারণ শোনো: ${word.term}`} onClick={() => playPronunciation(word.term)}><Volume2 className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label={`${saved ? "Unsave" : "Save"} ${word.term}`} aria-pressed={saved} onClick={() => toggleSaved(word)}><Bookmark className={`h-4 w-4 ${saved ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-3 px-5 pb-5 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div><p className="text-[11px] font-semibold text-primary-foreground/70">শব্দভান্ডার</p><h1 className="text-xl font-bold text-primary-foreground">Word Mining</h1></div>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-24 pt-5">
        <section className="grid grid-cols-3 gap-2 border-b border-border pb-3" role="group" aria-label="Vocabulary collection">
          {([ ["basic", "Basic"], ["pro", "Pro"], ["grammar", "Grammar"] ] as const).map(([id, label]) => <Button key={id} type="button" variant={level === id ? "default" : "outline"} onClick={() => { setLevel(id); setCategory("All"); setPracticeFeedback(null); setVerbLimit(30); }}>{label}</Button>)}
        </section>

        {level === "pro" && <section className="flex gap-2 border-b border-border pb-3" role="group" aria-label="Pro vocabulary level">{([ ["useful", "Useful"], ["advanced", "Advanced"] ] as const).map(([id, label]) => <Button key={id} type="button" size="sm" variant={proTier === id ? "default" : "outline"} onClick={() => { setProTier(id); setCategory("All"); }}>{label}</Button>)}</section>}

        <section className="flex flex-wrap gap-2" role="group" aria-label="Word learning modes">
          <Button type="button" size="sm" variant={mode === "learn" ? "default" : "outline"} onClick={() => setMode("learn")}><BookOpen className="h-4 w-4" />শব্দ শেখো</Button>
          {saveModes.map((item) => <Button key={item.id} type="button" size="sm" variant={mode === item.id ? "default" : "outline"} onClick={() => { setMode(item.id); setPracticeFeedback(null); }}><item.icon className="h-4 w-4" />{item.label}</Button>)}
        </section>

        <section className="grid grid-cols-2 gap-3 border-y border-border py-3 sm:grid-cols-5" aria-label="Word Mining progress">
          <div><p className="text-xs text-muted-foreground">Saved / নিজের শব্দ</p><p className="text-lg font-bold text-foreground">{savedWords.length}</p></div>
          <div><p className="text-xs text-muted-foreground">অনুশীলন</p><p className="text-lg font-bold text-foreground">{store.correct + store.incorrect}</p></div>
          <div><p className="text-xs text-muted-foreground">সঠিক</p><p className="text-lg font-bold text-primary">{store.correct}</p></div>
          <div><p className="text-xs text-muted-foreground">ভুল</p><p className="text-lg font-bold text-destructive">{store.incorrect}</p></div>
          <div><p className="text-xs text-muted-foreground">Grammar পাঠ</p><p className="text-lg font-bold text-foreground">{store.completedGrammarTopics.length}/{GRAMMAR_TOPICS.length + ENGLISH_TENSES.length}</p></div>
        </section>

        {mode === "self-practice" ? (
          <section className="mx-auto w-full max-w-2xl" aria-label="Self practice">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-3"><div><h2 className="text-lg font-bold text-foreground">নিজে Practice</h2><p className="text-sm text-muted-foreground">{practiceWords.length}টি শব্দ থেকে অর্থ মনে করো</p></div><span className="text-xs text-muted-foreground">{store.correct} সঠিক · {store.incorrect} ভুল</span></div>
            {practiceWord ? <form onSubmit={submitPractice} className="space-y-4 py-7">
              <p className="text-xs font-semibold uppercase text-muted-foreground">বাংলা অর্থ লেখো</p><h3 className="break-words text-3xl font-bold text-foreground">{practiceTerm}</h3>
              {practicePronunciation && <p className="text-sm text-muted-foreground">উচ্চারণ: {practicePronunciation}</p>}
              <Input value={practiceAnswer} onChange={(event) => setPracticeAnswer(event.target.value)} placeholder="অর্থ লিখো" aria-label="বাংলা অর্থ" disabled={practiceFeedback !== null} />
              {practiceFeedback && <div className={`border-l-2 py-2 pl-3 ${practiceFeedback === "correct" ? "border-primary" : "border-destructive"}`}><p className="text-sm font-bold text-foreground">{practiceFeedback === "correct" ? "সঠিক উত্তর" : "আবার দেখে শেখো"}</p><p className="mt-1 text-sm text-muted-foreground">অর্থ: {practiceWord.meaning}</p>{practiceExample && <p className="mt-1 text-sm italic text-muted-foreground">{practiceExample}</p>}</div>}
              <div className="flex flex-wrap gap-2">{practiceFeedback ? <Button type="button" onClick={nextPractice}>পরের শব্দ <Check className="h-4 w-4" /></Button> : <Button type="submit" disabled={!practiceAnswer.trim()}>উত্তর যাচাই</Button>}<Button type="button" variant="outline" onClick={nextPractice}>Skip</Button></div>
            </form> : <p className="py-12 text-center text-sm text-muted-foreground">এই স্তরে অনুশীলনের শব্দ নেই।</p>}
          </section>
        ) : mode === "workspace" && level === "grammar" ? (
          <section className="space-y-5" aria-label="Grammar vocabulary workspace">
            <div><h2 className="text-lg font-bold text-foreground">নিজের Grammar Workspace</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">V0–V5-এর নিজের উদাহরণ ও ব্যাখ্যা যোগ করো।</p></div>
            <form onSubmit={addGrammarEntry} className="grid gap-3 sm:grid-cols-2">
              <Input value={grammarTerm} onChange={(event) => setGrammarTerm(event.target.value)} placeholder="শব্দ" aria-label="Grammar word" required />
              <Input value={grammarPronunciation} onChange={(event) => setGrammarPronunciation(event.target.value)} placeholder="বাংলা উচ্চারণ" aria-label="Grammar pronunciation" />
              <Input value={grammarMeaning} onChange={(event) => setGrammarMeaning(event.target.value)} placeholder="বাংলা অর্থ" aria-label="Grammar meaning" required />
              <Input value={grammarPartOfSpeech} onChange={(event) => setGrammarPartOfSpeech(event.target.value)} placeholder="Part of Speech" aria-label="Part of Speech" />
              <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-3">
                {GRAMMAR_LEVELS.map((label, index) => <label key={label} className="text-xs font-semibold text-muted-foreground">{label}<Input value={grammarForms[index]} onChange={(event) => setGrammarForms((current) => current.map((form, formIndex) => formIndex === index ? event.target.value : form) as [string, string, string, string, string, string])} aria-label={label} /></label>)}
              </div>
              <Textarea value={grammarExplanation} onChange={(event) => setGrammarExplanation(event.target.value)} placeholder="নিজস্ব ব্যাখ্যা বা উদাহরণ" aria-label="Grammar explanation" rows={3} className="sm:col-span-2" />
              <Button type="submit" className="sm:col-span-2 sm:justify-self-start">নিজস্ব Grammar entry সেভ করো</Button>
            </form>
          </section>
        ) : mode === "workspace" ? (
          <section className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" aria-label="Personal vocabulary workspace">
            <form onSubmit={addUserWord} className="space-y-3 border-b border-border pb-5 lg:border-b-0 lg:border-r lg:pr-6">
              <h2 className="text-lg font-bold text-foreground">নিজের Vocabulary Workspace</h2>
              <Input value={customTerm} onChange={(event) => setCustomTerm(event.target.value)} placeholder="শব্দ বা phrase" aria-label="শব্দ বা phrase" required />
              <Input value={customPronunciation} onChange={(event) => setCustomPronunciation(event.target.value)} placeholder="বাংলা উচ্চারণ" aria-label="বাংলা উচ্চারণ" />
              <Textarea value={customMeaning} onChange={(event) => setCustomMeaning(event.target.value)} placeholder="বাংলা অর্থ" aria-label="অর্থ" required rows={2} />
              <Input value={customExample} onChange={(event) => setCustomExample(event.target.value)} placeholder="Example sentence" aria-label="Example sentence" />
              <Input value={customTranslation} onChange={(event) => setCustomTranslation(event.target.value)} placeholder="উদাহরণের বাংলা অনুবাদ" aria-label="উদাহরণের বাংলা অনুবাদ" />
              <Input value={customSubject} onChange={(event) => setCustomSubject(event.target.value)} placeholder="বিষয় বা উৎস" aria-label="বিষয় বা উৎস" />
              <Button type="submit" disabled={!customTerm.trim() || !customMeaning.trim()} className="w-full">আমার শব্দে যোগ করো</Button>
            </form>
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-foreground">সেভ করা শব্দ · {savedWords.length}</h2>
              {savedWords.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">একটি শব্দ সেভ করো বা নিজের শব্দ যোগ করো।</p> : savedWords.map((word) => <article key={word.id} className="flex items-start gap-3 border-b border-border py-3"><div className="min-w-0 flex-1"><h3 className="font-bold text-foreground">{word.term}</h3><p className="text-sm text-muted-foreground">{word.meaning}</p>{word.example && <p className="mt-1 text-xs italic text-muted-foreground">{word.example}</p>}</div><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${word.term}`} onClick={() => setStore((current) => ({ ...current, savedIds: current.savedIds.filter((id) => id !== word.id), customWords: current.customWords.filter((entry) => entry.id !== word.id) }))}><Trash2 className="h-4 w-4" /></Button></article>)}
              {level === "grammar" && store.grammarEntries.map((entry) => <article key={entry.id} className="border-b border-border py-3"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h3 className="font-bold text-foreground">{entry.term} <span className="text-xs font-normal text-muted-foreground">{entry.partOfSpeech}</span></h3><p className="text-sm text-muted-foreground">{entry.meaning}</p><div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">{entry.forms.map((form, index) => <p key={`${entry.id}-${GRAMMAR_LEVELS[index]}`}><span className="font-bold text-primary">{GRAMMAR_LEVELS[index]}</span> · {form || "—"}</p>)}</div>{entry.explanation && <p className="mt-2 text-xs text-muted-foreground">{entry.explanation}</p>}</div><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${entry.term}`} onClick={() => setStore((current) => ({ ...current, grammarEntries: current.grammarEntries.filter((item) => item.id !== entry.id) }))}><Trash2 className="h-4 w-4" /></Button></div></article>)}
            </div>
          </section>
        ) : (
          <section className="space-y-4" aria-label={`${level} vocabulary library`}>
            {level === "grammar" ? (
              <div className="space-y-4">
                <div><h2 className="text-lg font-bold text-foreground">Grammar · V0–V5</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">V0/V1 হলো base verb; V2 অতীত, V3 past participle, V4 third-person singular, V5 -ing form.</p></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{GRAMMAR_LEVELS.map((label, index) => <div key={label} className="border border-border px-3 py-2"><p className="font-bold text-primary">{label}</p><p className="mt-1 text-xs text-muted-foreground">{["Base form", "Present/base", "Past", "Past participle", "He/she/it", "-ing form"][index]}</p></div>)}</div>
                <div className="space-y-3 border-b border-border pb-4" aria-label="Verb forms library">
                  <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-base font-bold text-foreground">Verb Forms</h3><p className="text-xs text-muted-foreground">{WORD_MINING_VERBS.length}টি সাধারণ verb · বাংলা অর্থ ও উচ্চারণ</p></div><Input value={verbQuery} onChange={(event) => { setVerbQuery(event.target.value); setVerbLimit(30); }} placeholder="Verb বা বাংলা অর্থ খুঁজো" aria-label="Verb library search" className="sm:max-w-xs" /></div>
                  <div className="divide-y divide-border">{filteredVerbs.slice(0, verbLimit).map((verb) => <article key={verb.id} className="py-3"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h4 className="font-bold text-foreground">{verb.forms[0]} <span className="text-sm font-normal text-muted-foreground">· {verb.meaning}</span></h4><p className="mt-1 text-xs text-muted-foreground">বাংলা উচ্চারণ: {verb.pronunciation}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`${verb.forms[0]} উচ্চারণ শোনো`} onClick={() => playPronunciation(verb.forms[0])}><Volume2 className="h-4 w-4" /></Button></div><div className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-6">{GRAMMAR_LEVELS.map((label, index) => <div key={`${verb.id}-${label}`} className="min-w-0 border border-border px-2 py-2"><span className="block text-[10px] font-bold text-primary">{label}</span><span className="mt-1 block break-words text-xs text-foreground">{verb.forms[index]}</span></div>)}</div></article>)}</div>
                  {verbLimit < filteredVerbs.length && <Button type="button" variant="outline" size="sm" onClick={() => setVerbLimit((limit) => limit + 30)}>আরও verb দেখো</Button>}
                  {filteredVerbs.length === 0 && <p className="py-5 text-center text-sm text-muted-foreground">এই খোঁজে কোনো verb নেই। Word Meaning-এ খুঁজে AI সহায়তা নাও।</p>}
                </div>
                <div className="space-y-3 border-b border-border pb-4" aria-label="Twelve English tenses">
                  <div><h3 className="text-base font-bold text-foreground">Tense · ১২টি রূপ</h3><p className="text-xs text-muted-foreground">Structure দেখা ও বাংলায় উদাহরণসহ শেখার জন্য AI lesson খোলো।</p></div>
                  <div className="grid gap-2 sm:grid-cols-2">{ENGLISH_TENSES.map((tense) => {
                    const completed = store.completedGrammarTopics.includes(tense.name);
                    return <article key={tense.name} className="border border-border p-3"><div className="flex items-start justify-between gap-2"><div><h4 className="text-sm font-bold text-foreground">{tense.name}</h4><p className="text-xs text-muted-foreground">{tense.bengali}</p></div><Button type="button" size="sm" variant={completed ? "secondary" : "outline"} onClick={() => toggleGrammarComplete(tense.name)}>{completed ? "সম্পন্ন" : "চিহ্নিত"}</Button></div><p className="mt-2 text-xs leading-relaxed text-foreground">{tense.structure}</p><div className="mt-2 flex flex-wrap gap-2"><Button type="button" size="sm" onClick={() => openGrammarTopic(tense.name, false)}><Sparkles className="h-4 w-4" />শিখি</Button><Button type="button" size="sm" variant="outline" onClick={() => openGrammarTopic(tense.name, true)}>Practice</Button></div></article>;
                  })}</div>
                </div>
                <div className="space-y-3 border-b border-border pb-4">
                  <div><h3 className="text-base font-bold text-foreground">SSC English Grammar</h3><p className="mt-1 text-xs leading-relaxed text-muted-foreground">ব্যাখ্যা ও অনুশীলন AI তৈরি করবে; বিগত বোর্ড প্রশ্ন বা যাচাইকৃত পাঠ্যবইয়ের বিষয়বস্তু হিসেবে দেখানো হবে না।</p></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {GRAMMAR_TOPICS.map((topic) => {
                      const completed = store.completedGrammarTopics.includes(topic);
                      return <article key={topic} className="border border-border p-3">
                        <div className="flex items-start justify-between gap-2"><h4 className="text-sm font-bold text-foreground">{topic}</h4><Button type="button" size="sm" variant={completed ? "secondary" : "outline"} onClick={() => toggleGrammarComplete(topic)}>{completed ? "সম্পন্ন" : "চিহ্নিত"}</Button></div>
                        <div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" onClick={() => openGrammarTopic(topic, false)}><Sparkles className="h-4 w-4" />শিখি</Button><Button type="button" size="sm" variant="outline" onClick={() => openGrammarTopic(topic, true)}>Practice</Button></div>
                      </article>;
                    })}
                  </div>
                </div>
                {store.grammarEntries.length > 0 ? store.grammarEntries.map((entry) => <article key={entry.id} className="border-b border-border py-3"><h3 className="font-bold text-foreground">{entry.term} · {entry.meaning}</h3><div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">{entry.forms.map((form, index) => <p key={`${entry.id}-${index}`}><span className="font-bold text-primary">{GRAMMAR_LEVELS[index]}</span> · {form || "—"}</p>)}</div></article>) : <p className="py-8 text-center text-sm text-muted-foreground">এখনও কোনো নিজস্ব Grammar entry নেই।</p>}
              </div>
            ) : (
              <>
                <section className="space-y-3 border-b border-border pb-4" aria-label="Word meaning lookup">
                  <div><h2 className="text-lg font-bold text-foreground">Word Meaning</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">সঞ্চিত শব্দগুলো থেকে তাৎক্ষণিক ফল পাওয়া যায়। অন্য শব্দের উত্তর AI তৈরি করবে, তাই নির্ভরযোগ্য dictionary-তে মিলিয়ে নাও।</p></div>
                  <form onSubmit={lookupDictionaryWord} className="flex flex-wrap gap-2">
                    <Input value={lookupWord} onChange={(event) => setLookupWord(event.target.value)} aria-label="English word lookup" placeholder="English word লেখো" className="min-w-[180px] flex-1" />
                    <Button type="submit" disabled={lookupLoading || !lookupWord.trim()}>{lookupLoading ? "খোঁজা হচ্ছে…" : "অর্থ খোঁজো"}</Button>
                  </form>
                  {store.recentLookups.length > 0 && <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-semibold text-muted-foreground">সাম্প্রতিক:</span>{store.recentLookups.map((word) => <Button key={word} type="button" size="sm" variant="ghost" onClick={() => setLookupWord(word)}>{word}</Button>)}</div>}
                  {lookupResult && <div className="border-l-2 border-accent py-2 pl-3"><p className="mb-1 text-[10px] font-semibold text-muted-foreground">{BASIC_WORDS.some((word) => word.term.toLocaleLowerCase() === lookupWord.trim().toLocaleLowerCase()) || PRO_WORDS.some((word) => word.term.toLocaleLowerCase() === lookupWord.trim().toLocaleLowerCase()) ? "SSC Master AI vocabulary entry" : "AI-generated learning aid · dictionary source নয়"}</p><SafeMarkdown>{lookupResult}</SafeMarkdown></div>}
                </section>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="শব্দ, অর্থ বা উদাহরণ খুঁজো" className="pl-9" /></div>
                  <Select value={category} onValueChange={setCategory}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent>{categories.map((item) => <SelectItem key={item} value={item}>{item === "All" ? "সব বিভাগ" : item}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="divide-y divide-border">{visibleWords.map(renderWordCard)}</div>
                {visibleWords.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">এই খোঁজে কোনো শব্দ নেই।</p>}
              </>
            )}
          </section>
        )}
      </main>
    </AppLayout>
  );
};

export default WordMiningPage;