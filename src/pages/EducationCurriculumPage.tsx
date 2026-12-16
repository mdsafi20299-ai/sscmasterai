import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bookmark, Check, ChevronLeft, ChevronRight, GraduationCap, LoaderCircle, Mic, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import AnswerActions from "@/components/AnswerActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { EDUCATION_CURRICULUM, EDUCATION_GROUPS, findCurriculumTopic } from "@/data/educationCurriculum";
import { fetchContent } from "@/lib/adminContent";
import { buildEducationLessonPrompt, matchEducationLesson, parseEducationLesson, type EducationLessonContent } from "@/lib/educationLessons";
import { captionAtProgress, splitNarrationText, subtitleWordAt } from "@/lib/lessonNarration";
import { supabase } from "@/integrations/supabase/client";
import { getActiveModel } from "@/data/aiModels";
import { getAiSettings, pauseSpeaking, resumeSpeaking, speakSmart, stopSpeaking } from "@/lib/aiAssistant";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import type { CurriculumTopic } from "@/data/educationCurriculum";

type ProgressState = { completedAt: string | null; bookmarked: boolean; quizScore: number | null };
type ProgressRow = { lesson_id: string; completed_at: string | null; bookmarked: boolean; quiz_score: number | null };
const emptyProgress: ProgressState = { completedAt: null, bookmarked: false, quizScore: null };
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const parseGuestProgress = (raw: string | null): Record<string, ProgressState> => {
  try {
    const value: unknown = JSON.parse(raw || "{}");
    if (!isRecord(value)) return {};
    const entries = Object.entries(value).filter((entry): entry is [string, Record<string, unknown>] => isRecord(entry[1]));
    return Object.fromEntries(entries.map(([id, entry]) => [id, {
      completedAt: typeof entry.completedAt === "string" ? entry.completedAt : null,
      bookmarked: entry.bookmarked === true,
      quizScore: typeof entry.quizScore === "number" ? entry.quizScore : null,
    }]));
  } catch {
    return {};
  }
};

const EducationCurriculumPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { studentClass, educationTypeChosen, books } = useSchoolLibrary();
  const [classCurriculum, setClassCurriculum] = useState<CurriculumTopic[]>([]);
  const [verifiedText, setVerifiedText] = useState<Record<string, string>>({});
  const classGroups = [...new Set(classCurriculum.map((item) => item.group))];
  const [group, setGroup] = useState(EDUCATION_GROUPS[0] ?? "বাংলা");
  const [selectedId, setSelectedId] = useState(EDUCATION_CURRICULUM[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [publishedLessons, setPublishedLessons] = useState<EducationLessonContent[]>([]);
  const [generatedLesson, setGeneratedLesson] = useState("");
  const [generating, setGenerating] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<string, ProgressState>>({});
  const [progressLoading, setProgressLoading] = useState(true);
  const [voiceLanguage, setVoiceLanguage] = useState("bn-BD");
  const [voiceSpeed, setVoiceSpeed] = useState(1);
  const [voiceVolume, setVoiceVolume] = useState(1);
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [narrationPaused, setNarrationPaused] = useState(false);
  const [currentSentence, setCurrentSentence] = useState("");
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [voiceNotice, setVoiceNotice] = useState("");
  const narrationRef = useRef<string[]>([]);
  const guestProgressKey = "ssc-education-learning-progress-v1";

  useEffect(() => {
    let active = true;
    setClassCurriculum([]); setVerifiedText({}); setSelectedId(""); setGeneratedLesson(""); stopSpeaking();
    if (books.length === 0) return;
    void supabase.from("school_book_sections").select("*").in("book_id", books.map((book) => book.id)).eq("verified", true).eq("published", true).order("sort_order").then(({ data, error }) => {
      if (!active || error) return;
      const topics: CurriculumTopic[] = (data ?? []).filter((section) => section.section_type === "topic").flatMap((section) => {
        const book = books.find((item) => item.id === section.book_id);
        const chapter = data?.find((item) => item.id === section.parent_id);
        return book && chapter ? [{ id: section.id, group: book.title, subject: book.title, chapter: chapter.title, topic: section.title, kind: "concept" as const }] : [];
      });
      setClassCurriculum(topics); setGroup(topics[0]?.group ?? ""); setSelectedId(topics[0]?.id ?? "");
      setVerifiedText(Object.fromEntries((data ?? []).filter((section) => section.lesson_text).map((section) => [section.id, section.lesson_text ?? ''])));
    });
    return () => { active = false; };
  }, [books, studentClass]);
  const groupTopics = useMemo(() => classCurriculum.filter((item) => item.group === group), [group, classCurriculum]);
  const subjects = useMemo(() => [...new Set(groupTopics.map((item) => item.subject))], [groupTopics]);
  const selectedTopic = classCurriculum.find((item) => item.id === selectedId) ?? groupTopics[0];
  const subject = selectedTopic?.subject ?? subjects[0] ?? "";
  const subjectTopics = useMemo(() => groupTopics.filter((item) => item.subject === subject), [groupTopics, subject]);
  const chapters = useMemo(() => [...new Set(subjectTopics.map((item) => item.chapter))], [subjectTopics]);
  const chapter = selectedTopic?.chapter ?? chapters[0] ?? "";
  const chapterTopics = useMemo(() => subjectTopics.filter((item) => item.chapter === chapter), [subjectTopics, chapter]);
  const visibleTopics = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return chapterTopics.filter((item) => !term || `${item.topic} ${item.chapter} ${item.subject}`.toLocaleLowerCase().includes(term));
  }, [chapterTopics, search]);
  const publishedLesson = selectedTopic ? matchEducationLesson(selectedTopic, publishedLessons) : undefined;
  const simulationId = publishedLesson?.simulationId ?? selectedTopic?.simulationId;
  const lessonText = generatedLesson || (publishedLesson ? [publishedLesson.englishStory, publishedLesson.bengaliMeaning, publishedLesson.lessonText].filter(Boolean).join("\n\n") : verifiedText[selectedTopic?.id ?? ''] ?? "");
  const selectedProgress = selectedTopic ? progressMap[selectedTopic.id] ?? emptyProgress : emptyProgress;
  const completedCount = Object.values(progressMap).filter((entry) => Boolean(entry.completedAt)).length;
  const bookmarkedCount = Object.values(progressMap).filter((entry) => entry.bookmarked).length;
  const subtitleParts = subtitleWordAt(currentSentence, currentCharIndex);

  const loadPublishedLessons = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const rows = await fetchContent("lesson");
      setPublishedLessons(rows.map((row) => parseEducationLesson(row)).filter((item): item is EducationLessonContent => item !== null));
    } catch {
      setPublishedLessons([]);
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  useEffect(() => { void loadPublishedLessons(); }, [loadPublishedLessons]);

  useEffect(() => {
    let active = true;
    setProgressLoading(true);
    if (!user?.id) {
      setProgressMap(parseGuestProgress(localStorage.getItem(guestProgressKey)));
      setProgressLoading(false);
      return () => { active = false; };
    }
    void supabase.from("education_learning_progress")
      .select("lesson_id,completed_at,bookmarked,quiz_score")
      .eq("user_id", user.id)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setProgressMap({});
          toast({ title: "শেখার অগ্রগতি লোড হয়নি", variant: "destructive" });
        } else {
          const next = Object.fromEntries(((data ?? []) as ProgressRow[]).map((row) => [row.lesson_id, {
            completedAt: row.completed_at,
            bookmarked: row.bookmarked,
            quizScore: row.quiz_score,
          }]));
          setProgressMap(next);
        }
        setProgressLoading(false);
      });
    return () => { active = false; };
  }, [user?.id, toast]);

  useEffect(() => () => {
    stopSpeaking();
  }, []);

  useEffect(() => {
    setGeneratedLesson("");
    setCurrentSentence("");
    setCurrentCharIndex(0);
    setVoiceNotice("");
    stopSpeaking();
    setSpeaking(false);
    setNarrationPaused(false);
  }, [selectedId]);

  const selectGroup = (value: string) => {
    const first = classCurriculum.find((item) => item.group === value);
    setGroup(value);
    if (first) setSelectedId(first.id);
  };

  const selectSubject = (value: string) => {
    const first = groupTopics.find((item) => item.subject === value);
    if (first) setSelectedId(first.id);
  };

  const selectChapter = (value: string) => {
    const first = subjectTopics.find((item) => item.chapter === value);
    if (first) setSelectedId(first.id);
  };

  const saveProgress = async (lessonId: string, patch: Partial<ProgressState>) => {
    const now = new Date().toISOString();
    const next = { ...(progressMap[lessonId] ?? emptyProgress), ...patch };
    setProgressMap((current) => ({ ...current, [lessonId]: next }));
    if (!user?.id) {
      const saved = { ...progressMap, [lessonId]: next };
      try { localStorage.setItem(guestProgressKey, JSON.stringify(saved)); } catch { /* Keep this device's session usable. */ }
      return;
    }
    const { error } = await supabase.from("education_learning_progress").upsert({
      user_id: user.id,
      lesson_id: lessonId,
      completed_at: next.completedAt,
      bookmarked: next.bookmarked,
      quiz_score: next.quizScore,
      last_opened_at: now,
      updated_at: now,
    }, { onConflict: "user_id,lesson_id" });
    if (error) toast({ title: "অগ্রগতি সংরক্ষণ হয়নি", variant: "destructive" });
  };

  const generateLesson = async () => {
    if (!selectedTopic || generating) return;
    setGenerating(true);
    setGeneratedLesson("");
    setVoiceNotice("");
    const excerpt = verifiedText[selectedTopic.id];
    const prompt = `শিক্ষার্থীর Class ${studentClass}. ${buildEducationLessonPrompt(selectedTopic)}${excerpt ? `\nVerified textbook excerpt:\n${excerpt.slice(0, 12000)}\nউপরের পাঠ্যাংশ অনুযায়ী বোঝাও; এর বাইরের উদাহরণকে AI practice বলো।` : ''}`;
    try {
      const { data, error } = await supabase.functions.invoke<unknown>("chat", {
        body: { mode: "ask", aiModel: getActiveModel().id, messages: [{ role: "user", content: prompt }], message: prompt, requestId: crypto.randomUUID(), jsonResponse: true },
      });
      if (error) throw error;
      const answer = typeof data === "string" ? data : isRecord(data) && typeof data.content === "string" ? data.content : "";
      if (!answer.trim()) throw new Error("empty_lesson");
      setGeneratedLesson(answer);
    } catch {
      toast({ title: "AI পাঠ তৈরি হয়নি", description: "আবার চেষ্টা করো বা প্রকাশিত পাঠ দেখো।", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const playSentence = useCallback((index: number) => {
    const sentence = narrationRef.current[index];
    if (!sentence) {
      setSpeaking(false);
      setNarrationPaused(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.lang = voiceLanguage;
    utterance.rate = voiceSpeed;
    utterance.volume = voiceVolume;
    const languagePrefix = voiceLanguage.split("-")[0];
    const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLocaleLowerCase().startsWith(languagePrefix.toLocaleLowerCase()));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => { setCurrentSentence(sentence); setCurrentCharIndex(0); };
    utterance.onboundary = (event) => setCurrentCharIndex(event.charIndex);
    utterance.onend = () => {
      if (index + 1 < narrationRef.current.length) playSentence(index + 1);
      else { setSpeaking(false); setNarrationPaused(false); }
    };
    utterance.onerror = () => { setSpeaking(false); setNarrationPaused(false); setVoiceNotice("এই ডিভাইসে নির্বাচিত ভাষার voice পাওয়া যায়নি।"); };
    window.speechSynthesis.speak(utterance);
  }, [voiceLanguage, voiceSpeed, voiceVolume]);

  const updateSubtitleFromProgress = (progress: number) => {
    const position = captionAtProgress(narrationRef.current, progress);
    const sentence = narrationRef.current[position.sentenceIndex];
    if (!sentence) return;
    setCurrentSentence(sentence);
    setCurrentCharIndex(position.charIndex);
  };

  const startNarration = () => {
    if (!lessonText.trim()) return;
    if (!("speechSynthesis" in window)) {
      setVoiceNotice("এই browser-এ voice narration পাওয়া যায়নি।");
      return;
    }
    stopSpeaking();
    narrationRef.current = splitNarrationText(lessonText);
    setCurrentSentence("");
    setCurrentCharIndex(0);
    setVoiceNotice("");
    setNarrationPaused(false);
    const languagePrefix = voiceLanguage.split("-")[0] ?? "bn";
    const hasDeviceVoice = window.speechSynthesis.getVoices().some((voice) => voice.lang.toLocaleLowerCase().startsWith(languagePrefix.toLocaleLowerCase()));
    if (hasDeviceVoice) {
      setSpeaking(true);
      playSentence(0);
      return;
    }
    setSpeaking(true);
    const settings = { ...getAiSettings(), voiceLanguage, voiceSpeed };
    void speakSmart(lessonText, settings, {
      onStart: () => setVoiceNotice(""),
      onProgress: updateSubtitleFromProgress,
      onEnd: () => { setSpeaking(false); setNarrationPaused(false); },
      onUnavailable: () => { setSpeaking(false); setNarrationPaused(false); setVoiceNotice("এই browser বা voice service-এ নির্বাচিত ভাষার narration পাওয়া যায়নি।"); },
    }).catch(() => {
      setSpeaking(false);
      setNarrationPaused(false);
      setVoiceNotice("Voice narration চালু হয়নি; লেখা পড়া চালিয়ে যেতে পারো।");
    });
  };

  const toggleNarration = () => {
    if (narrationPaused) {
      resumeSpeaking();
      setNarrationPaused(false);
      setSpeaking(true);
      return;
    }
    if (speaking) {
      pauseSpeaking();
      setSpeaking(false);
      setNarrationPaused(true);
      return;
    }
    startNarration();
  };

  const replayNarration = () => startNarration();

  const openLessonPractice = (mode: "ask" | "quiz") => {
    if (!selectedTopic) return;
    const prompt = mode === "quiz"
      ? `এই SSC পাঠ ${selectedTopic.subject} → ${selectedTopic.topic} থেকে একটি করে AI-generated MCQ দাও। আগে শুধু প্রশ্ন ও অপশন দাও; আমার উত্তর পাওয়ার পর যাচাই করে বাংলায় ব্যাখ্যা করো। কোনো প্রশ্নকে বিগত বোর্ড প্রশ্ন বলো না।`
      : `আমি ${selectedTopic.subject} → ${selectedTopic.chapter} → ${selectedTopic.topic} পাঠটি পড়ছি। সহজ বাংলায় আমার প্রশ্নের উত্তর দাও এবং অযাচাইকৃত তথ্য বা পাঠ্যবইয়ের হুবহু উদ্ধৃতি দিও না।`;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(prompt)}`);
  };

  const moveTopic = (direction: -1 | 1) => {
    if (!selectedTopic) return;
    const index = chapterTopics.findIndex((item) => item.id === selectedTopic.id);
    const next = chapterTopics[index + direction];
    if (next) setSelectedId(next.id);
  };

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-3 px-5 pb-5 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-primary-foreground/70">বিষয় · অধ্যায় · পাঠ</p><h1 className="text-xl font-bold text-primary-foreground">3D Learning Lab</h1></div>
        <Button type="button" variant="secondary" size="sm" onClick={() => navigate("/learning-lab")} className="shrink-0">3D মডেল</Button>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5">
        {classCurriculum.length === 0 && <section className="space-y-3 border-b border-border pb-5"><p className="text-sm text-muted-foreground">{!studentClass ? "প্রোফাইলে নিজের ক্লাস নির্বাচন করো।" : !educationTypeChosen ? "School/Madrasa বেছে নিলে শুধু তোমার পাঠ্যক্রমের বই ও পাঠ দেখানো হবে।" : `Class ${studentClass}-এর যাচাইকৃত অধ্যায়ভিত্তিক পাঠ এখনো যুক্ত হয়নি।`}</p><Button variant="outline" onClick={() => navigate("/all-books")}>আসল পাঠ্যবই দেখো</Button></section>}
        <section className="grid gap-3 border-b border-border pb-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="বিষয় নির্বাচন">
          <label className="text-xs font-semibold text-muted-foreground">বিষয় বিভাগ<Select value={group} onValueChange={selectGroup}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{classGroups.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-xs font-semibold text-muted-foreground">বিষয়<Select value={subject} onValueChange={selectSubject}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{subjects.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-xs font-semibold text-muted-foreground">অধ্যায়<Select value={chapter} onValueChange={selectChapter}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{chapters.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-xs font-semibold text-muted-foreground">পাঠ<Select value={selectedTopic?.id ?? ""} onValueChange={setSelectedId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{chapterTopics.map((item) => <SelectItem key={item.id} value={item.id}>{item.topic}</SelectItem>)}</SelectContent></Select></label>
        </section>

        <section className="grid grid-cols-2 gap-3 border-b border-border pb-4 sm:grid-cols-4" aria-label="শেখার অগ্রগতি">
          <div><p className="text-xs text-muted-foreground">সম্পন্ন পাঠ</p><p className="text-lg font-bold text-foreground">{completedCount}</p></div>
          <div><p className="text-xs text-muted-foreground">বুকমার্ক</p><p className="text-lg font-bold text-foreground">{bookmarkedCount}</p></div>
          <div><p className="text-xs text-muted-foreground">মোট বিষয়</p><p className="text-lg font-bold text-foreground">{classGroups.length}</p></div>
          <div><p className="text-xs text-muted-foreground">পাঠের তালিকা</p><p className="text-lg font-bold text-foreground">{classCurriculum.length}</p></div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div><p className="text-xs font-semibold text-primary">{selectedTopic?.group} · {selectedTopic?.subject}</p><h2 className="mt-1 text-lg font-bold text-foreground">{selectedTopic?.topic}</h2><p className="mt-1 text-xs text-muted-foreground">{selectedTopic?.chapter}</p></div>
              {simulationId ? <Button type="button" size="sm" variant="outline" onClick={() => navigate(`/learning-lab/models?topic=${encodeURIComponent(simulationId)}`)}>3D model</Button> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void generateLesson()} disabled={generating || !selectedTopic}>
                {generating ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {publishedLesson ? "AI ব্যাখ্যা তৈরি" : "AI দিয়ে পাঠ তৈরি"}
              </Button>
              <Button type="button" variant={selectedProgress.bookmarked ? "secondary" : "outline"} disabled={progressLoading} onClick={() => void saveProgress(selectedTopic?.id ?? "", { bookmarked: !selectedProgress.bookmarked })}>
                <Bookmark className={`h-4 w-4 ${selectedProgress.bookmarked ? "fill-current" : ""}`} />{selectedProgress.bookmarked ? "সেভ করা" : "বুকমার্ক"}
              </Button>
              <Button type="button" variant={selectedProgress.completedAt ? "secondary" : "outline"} disabled={progressLoading} onClick={() => void saveProgress(selectedTopic?.id ?? "", { completedAt: selectedProgress.completedAt ? null : new Date().toISOString() })}>
                <Check className="h-4 w-4" />{selectedProgress.completedAt ? "সম্পন্ন" : "সম্পন্ন চিহ্নিত"}
              </Button>
            </div>
            <p className="text-[10px] leading-relaxed text-muted-foreground">AI পাঠ তৈরি করলে সাধারণ দৈনিক AI credits ব্যবহার হতে পারে।</p>
            {libraryLoading ? <p className="text-xs text-muted-foreground">প্রকাশিত পাঠ খোঁজা হচ্ছে…</p> : publishedLesson && <p className="text-xs text-muted-foreground">Admin-প্রকাশিত পাঠ · বিষয়বস্তু সম্পাদনা শুধু Admin পারে</p>}
            {!simulationId && <p className="border-l-2 border-accent py-1 pl-3 text-xs leading-relaxed text-muted-foreground">এই পাঠের 3D দৃশ্য এখনো যুক্ত হয়নি।</p>}
            <div className="flex items-center gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" size="icon" aria-label="আগের পাঠ" disabled={!chapterTopics.findIndex((item) => item.id === selectedTopic?.id)} onClick={() => moveTopic(-1)}><ChevronLeft className="h-4 w-4" /></Button>
              <div className="relative min-w-0 flex-1"><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="এই অধ্যায়ে পাঠ খুঁজো" aria-label="পাঠ খুঁজো" /></div>
              <Button type="button" variant="ghost" size="icon" aria-label="পরের পাঠ" disabled={chapterTopics.findIndex((item) => item.id === selectedTopic?.id) < 0 || chapterTopics.findIndex((item) => item.id === selectedTopic?.id) >= chapterTopics.length - 1} onClick={() => moveTopic(1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            {search.trim() && visibleTopics.length > 0 && <div className="max-h-40 overflow-y-auto divide-y divide-border">{visibleTopics.map((item) => <Button key={item.id} type="button" variant="ghost" className="h-auto w-full justify-start whitespace-normal py-2 text-left" onClick={() => { setSelectedId(item.id); setSearch(""); }}>{item.topic}</Button>)}</div>}
          </div>

          <div className="space-y-4">
            <section className="border-b border-border pb-4" aria-label="Voice narration and subtitles">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-sm font-bold text-foreground">Voice & Subtitle</h3><p className="text-xs text-muted-foreground">শিক্ষকের কথা শুনে সঙ্গে সঙ্গে লেখা অনুসরণ করো</p></div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={voiceLanguage} onValueChange={setVoiceLanguage}><SelectTrigger className="h-9 w-28"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bn-BD">বাংলা</SelectItem><SelectItem value="en-US">English</SelectItem></SelectContent></Select>
                  <Button type="button" size="icon" variant="outline" aria-label={subtitlesOn ? "সাবটাইটেল বন্ধ" : "সাবটাইটেল চালু"} aria-pressed={subtitlesOn} onClick={() => setSubtitlesOn((value) => !value)}>{subtitlesOn ? <Mic className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</Button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={toggleNarration} disabled={!lessonText}>{speaking ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{speaking ? "Pause" : "Play"}</Button>
                <Button type="button" size="sm" variant="outline" onClick={replayNarration} disabled={!lessonText}><RotateCcw className="h-4 w-4" />আবার শোনো</Button>
                <label className="flex min-w-32 flex-1 items-center gap-2 text-[11px] text-muted-foreground">গতি<input aria-label="কথার গতি" type="range" min={0.7} max={1.3} step={0.1} value={voiceSpeed} onChange={(event) => setVoiceSpeed(Number(event.target.value))} className="w-full accent-primary" /></label>
                <label className="flex min-w-32 flex-1 items-center gap-2 text-[11px] text-muted-foreground"><Volume2 className="h-4 w-4" /><input aria-label="কথার আওয়াজ" type="range" min={0} max={1} step={0.1} value={voiceVolume} onChange={(event) => setVoiceVolume(Number(event.target.value))} className="w-full accent-primary" /></label>
              </div>
              {voiceNotice && <p className="mt-2 text-xs text-muted-foreground">{voiceNotice}</p>}
              {subtitlesOn && currentSentence && <div className="mt-3 border-l-2 border-primary py-2 pl-3" aria-live="polite"><p className="text-[10px] font-semibold text-muted-foreground">শিক্ষক · Live subtitle</p><p className="mt-1 text-sm leading-relaxed text-foreground"><span>{subtitleParts.before}</span><span className="rounded-sm bg-primary/15 font-bold text-primary">{subtitleParts.active}</span><span>{subtitleParts.after}</span></p></div>}
            </section>

            <section aria-label="Lesson content">
              {generating && <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><LoaderCircle className="h-4 w-4 animate-spin" />পাঠ তৈরি হচ্ছে…</div>}
              {!generating && lessonText ? <div className="space-y-4"><div className="max-h-[36rem] overflow-y-auto pr-1"><SafeMarkdown className="ai-answer-markdown">{lessonText}</SafeMarkdown></div>
                {generatedLesson && <AnswerActions content={generatedLesson} source="Education Lesson" questionType="AI Lesson" />}
                {publishedLesson?.englishStory && <div className="border-t border-border pt-3"><h4 className="text-sm font-bold text-foreground">English Story</h4><SafeMarkdown>{publishedLesson.englishStory}</SafeMarkdown></div>}
                {publishedLesson?.bengaliMeaning && <div className="border-t border-border pt-3"><h4 className="text-sm font-bold text-foreground">বাংলা অর্থ</h4><SafeMarkdown>{publishedLesson.bengaliMeaning}</SafeMarkdown></div>}
                {publishedLesson?.vocabulary && <div className="border-t border-border pt-3"><h4 className="text-sm font-bold text-foreground">গুরুত্বপূর্ণ শব্দ</h4><SafeMarkdown>{publishedLesson.vocabulary}</SafeMarkdown></div>}
                <div className="flex flex-wrap gap-2 border-t border-border pt-3"><Button type="button" size="sm" variant="outline" onClick={() => openLessonPractice("ask")}><GraduationCap className="h-4 w-4" />পাঠ নিয়ে AI-কে জিজ্ঞাসা</Button><Button type="button" size="sm" variant="outline" onClick={() => openLessonPractice("quiz")}><Sparkles className="h-4 w-4" />AI Practice Quiz</Button></div>
                <p className="text-[10px] leading-relaxed text-muted-foreground">AI-তৈরি ব্যাখ্যা যাচাই করে পড়ো; এটি পাঠ্যবইয়ের হুবহু লেখা বা বোর্ডের যাচাইকৃত প্রশ্ন নয়।</p>
              </div> : !generating && <div className="border-l-2 border-border py-8 pl-4"><p className="text-sm font-semibold text-foreground">এই পাঠের লেখা এখনও তৈরি হয়নি</p><p className="mt-1 text-xs text-muted-foreground">প্রকাশিত পাঠ থাকলে তা দেখো, অথবা AI দিয়ে নতুন ব্যাখ্যা তৈরি করো।</p></div>}
            </section>
          </div>
        </section>
      </main>
    </AppLayout>
  );
};

export default EducationCurriculumPage;