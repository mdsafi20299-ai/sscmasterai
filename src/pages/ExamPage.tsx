import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowLeft, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AppLayout from "@/components/AppLayout";
import { saveExamRecord, type ExamRecord } from "@/lib/examHistory";
import { buildRepracticeSet, listExamAttempts, saveExamAttempt } from "@/lib/examAttempts";
import { generateExamReportPDF } from "@/lib/pdfReport";
import { createQuestionFingerprint, filterFreshQuestions, parseGeneratedQuestions, type DescriptiveQuestion, type GeneratedQuestion, type MultipleChoiceQuestion, type QuestionType } from "@/lib/questionGeneration";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { useBookChapters } from "@/hooks/useBookChapters";
import BookLogoGrid from "@/components/BookLogoGrid";
import ChoiceList from "@/components/ChoiceList";
import StudyPathBar from "@/components/StudyPathBar";
import SafeMarkdown from "@/components/SafeMarkdown";

type Question = MultipleChoiceQuestion;
type Difficulty = "easy" | "medium" | "hard";
type QuestionPattern = "syllabus" | "board-style";

const ExamPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const isDaily = searchParams.get("mode") === "daily";
  const requestedSubject = searchParams.get("subject");
  const { books, studentClass } = useSchoolLibrary();

  const [stage, setStage] = useState<"setup" | "loading" | "exam" | "practice" | "repeatReview" | "result">("setup");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savedRecord, setSavedRecord] = useState<ExamRecord | null>(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedChapter, setSelectedChapter] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [setupStep, setSetupStep] = useState<"book" | "chapter" | "topic" | "settings">("book");
  const [customTopic, setCustomTopic] = useState("");
  const [questionType, setQuestionType] = useState<QuestionType>("mcq");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [questionPattern, setQuestionPattern] = useState<QuestionPattern>("syllabus");
  const [count, setCount] = useState(isDaily ? 10 : 25);
  const [duration, setDuration] = useState(isDaily ? 10 : 25); // minutes

  const [questions, setQuestions] = useState<Question[]>([]);
  const [practiceQuestions, setPracticeQuestions] = useState<DescriptiveQuestion[]>([]);
  const [repeatReviewQuestions, setRepeatReviewQuestions] = useState<GeneratedQuestion[]>([]);
  const [showPracticeAnswers, setShowPracticeAnswers] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [historyNotice, setHistoryNotice] = useState("");
  const [historyWarning, setHistoryWarning] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const selectedBook = books.find((book) => book.title === selectedSubject) ?? null;
  const { chapters: bookChapters, source: chapterSource, loading: chaptersLoading } = useBookChapters(selectedBook, studentClass);
  const chapterTopics = bookChapters.find((chapter) => chapter.title === selectedChapter)?.topics ?? [];
  useEffect(() => { setSelectedSubject(""); setSelectedChapter(""); setSelectedTopic(""); setSetupStep("book"); }, [studentClass]);
  useEffect(() => {
    if (requestedSubject && books.some((book) => book.title === requestedSubject)) { setSelectedSubject(requestedSubject); setSetupStep("chapter"); }
  }, [books, requestedSubject]);
  const chooseBook = (title: string) => { setSelectedSubject(title); setSelectedChapter(""); setSelectedTopic(""); setCustomTopic(""); setSetupStep("chapter"); };
  const chooseChapter = (title: string) => { setSelectedChapter(title); setSelectedTopic(""); setCustomTopic(""); setSetupStep(title ? "topic" : "settings"); };
  const chooseTopic = (topic: string) => { setSelectedTopic(topic.slice(0, 200)); setSetupStep("settings"); };

  const loadQuestionHistory = async (ownerId: string, subject: string) => {
    const history: Array<{ question_text: string }> = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase.from("question_generation_history")
        .select("question_text")
        .eq("user_id", ownerId)
        .eq("subject", subject)
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const page = data ?? [];
      history.push(...page);
      if (page.length < pageSize) return history;
    }
  };

  useEffect(() => {
    if (stage === "exam" && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    } else if (stage === "exam" && timeLeft === 0) {
      finishExam();
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [stage, timeLeft]);

  const startExam = async () => {
    if (!selectedSubject || !studentClass || !books.some((book) => book.title === selectedSubject)) return;
    if (!user) {
      toast({ title: "Login দরকার", description: "AI-generated পরীক্ষা তৈরি করতে আগে লগইন করো।", variant: "destructive" });
      return;
    }
    setGenerationError("");
    setHistoryNotice("");
    setHistoryWarning("");
    setStage("loading");
    try {
      const history = await loadQuestionHistory(user.id, selectedSubject);
      const recentHistory = history.slice(0, 80).map((row, index) => `${index + 1}. ${row.question_text}`).join("\n");
      const chapterText = bookChapters.find((chapter) => chapter.title === selectedChapter)?.lessonText?.slice(0, 12_000) ?? "";
      const typeLabel = questionType === "mcq" ? "MCQ" : questionType === "cq" ? "CQ" : "SQ";
      const answerFormat = questionType === "mcq"
        ? `প্রতিটি প্রশ্নে চারটি options, 0-3 এর correctIndex এবং সংক্ষিপ্ত explanation দাও।`
        : `প্রতিটি প্রশ্নে একটি modelAnswer ও সংক্ষিপ্ত explanation দাও; options বা correctIndex দিও না।`;
      const prompt = `তুমি Class ${studentClass}-এর উপযোগী AI অনুশীলন প্রশ্ন তৈরি করবে। বিষয়: ${selectedSubject}${selectedChapter ? `, অধ্যায়: ${selectedChapter}` : ""}${selectedTopic.trim() ? `, নির্দিষ্ট topic: ${selectedTopic.trim()}` : ""}। Question type: ${typeLabel}। Difficulty: ${difficulty}। Pattern: ${questionPattern === "board-style" ? "বোর্ড-ধাঁচের অনুশীলন; কোনো আসল বোর্ড প্রশ্ন নয়" : "সিলেবাসভিত্তিক অনুশীলন"}। মোট ${count}টি প্রশ্ন দাও.

${chapterText ? `নিচের প্রকাশিত ও যাচাইকৃত অধ্যায়-সামগ্রীকে ভিত্তি করো; এর বাইরে নিশ্চিত নয় এমন তথ্য যোগ কোরো না:\n${chapterText}` : "অধ্যায়ের যাচাইকৃত পাঠ্য নেই; বিষয়, ক্লাস ও নির্বাচিত অধ্যায়ের মধ্যে সীমাবদ্ধ থেকে অনুশীলনী তৈরি করো এবং আসল বই/বোর্ড প্রশ্ন বলে দাবি কোরো না."}

আগে দেখা سوالগুলো পুনরায় তৈরি কোরো না; যথেষ্ট বিকল্প না থাকলে নতুন প্রশ্ন দাও এবং একই সেটে কোনো পুনরাবৃত্তি রেখো না.
${recentHistory ? `আগে তৈরি হওয়া প্রশ্ন—এগুলো এড়িয়ে চলো:\n${recentHistory}` : "এখনো কোনো প্রশ্নের ইতিহাস নেই."}

শুধু valid JSON array ফেরত দাও, কোনো extra text বা markdown ছাড়া। ${answerFormat}
${questionType === "mcq" ? `Format: [{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"..."}]` : `Format: [{"question":"...","modelAnswer":"...","explanation":"..."}]`}

এগুলো AI অনুশীলনী; কখনোই আসল/প্রকাশিত বোর্ড প্রশ্ন বা নিশ্চিত ভবিষ্যদ্বাণী হিসেবে উপস্থাপন কোরো না.`;
      const { data, error } = await supabase.functions.invoke<unknown>("chat", {
        body: {
          mode: "ask",
          messages: [{ role: "user", content: prompt }],
          message: prompt,
          requestId: crypto.randomUUID(),
          jsonResponse: true,
        },
      });
      if (error) throw error;
      const fullText = typeof data === "object" && data !== null && "content" in data && typeof data.content === "string" ? data.content : "";
      const parsed = parseGeneratedQuestions(fullText, questionType, count);
      const freshQuestions = filterFreshQuestions(parsed, history.map((row) => row.question_text));
      if (freshQuestions.length === 0) {
        setRepeatReviewQuestions(parsed);
        setHistoryNotice("এই বিষয়ের জন্য নতুন অদেখা প্রশ্ন পাওয়া যায়নি। নিচের আগের প্রশ্নগুলো শুধু রিভিশনের জন্য দেখানো হচ্ছে; নতুন পরীক্ষা শুরু হয়নি।");
        setStage("repeatReview");
        return;
      }

      if (freshQuestions.length < count) {
        setHistoryNotice(`নতুন প্রশ্নের সংখ্যা ${freshQuestions.length}টি; আগের প্রশ্ন বাদ দিয়ে এই ছোট সেটটি তৈরি হয়েছে।`);
      }
      const generationId = crypto.randomUUID();
      const records = await Promise.all(freshQuestions.map(async (question) => ({
        user_id: user.id,
        generation_id: generationId,
        question_text: question.question,
        subject: selectedSubject,
        chapter: selectedChapter || null,
        topic: selectedTopic.trim() || null,
        difficulty,
        question_type: questionType,
        fingerprint: await createQuestionFingerprint({ question: question.question, subject: selectedSubject, chapter: selectedChapter, topic: selectedTopic, type: questionType }),
        source_method: "ai_practice" as const,
      })));
      const { error: saveHistoryError } = await supabase.from("question_generation_history").upsert(records, { onConflict: "user_id,fingerprint", ignoreDuplicates: true });
      if (saveHistoryError) setHistoryWarning("প্রশ্নগুলো তৈরি হয়েছে, তবে ইতিহাসে সংরক্ষণ হয়নি; পরে একই প্রশ্ন আবার আসতে পারে।");

      setCurrentIdx(0);
      if (questionType === "mcq") {
        const mcqQuestions = freshQuestions.filter((question): question is MultipleChoiceQuestion => "options" in question);
        setQuestions(mcqQuestions);
        setAnswers(new Array(mcqQuestions.length).fill(-1));
        setTimeLeft(duration * 60);
        setStage("exam");
      } else {
        setPracticeQuestions(freshQuestions.filter((question): question is DescriptiveQuestion => "modelAnswer" in question));
        setShowPracticeAnswers(false);
        setStage("practice");
      }
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setGenerationError(code === "insufficient_valid_questions"
        ? "AI নির্ধারিত সংখ্যক সঠিক প্রশ্ন দিতে পারেনি। কম প্রশ্ন বা অন্য অধ্যায় বেছে আবার চেষ্টা করো।"
        : code === "invalid_question_json"
          ? "প্রশ্নের গঠন যাচাই করা যায়নি। আবার চেষ্টা করো।"
          : "প্রশ্ন তৈরি হয়নি। AI অনুরোধের সীমা বা সংযোগের কারণে পরে আবার চেষ্টা করো।");
      setStage("setup");
    }
  };

  const [repracticeLoading, setRepracticeLoading] = useState(false);
  const startSavedPractice = async () => {
    if (!user) {
      toast({ title: "Login দরকার", description: "জমা প্রশ্ন দেখতে আগে লগইন করো।", variant: "destructive" });
      return;
    }
    setRepracticeLoading(true);
    try {
      const set = buildRepracticeSet(await listExamAttempts(), count, selectedSubject || undefined);
      if (set.length === 0) {
        toast({ title: "জমা প্রশ্ন নেই", description: selectedSubject ? "এই বিষয়ে আগে একটা MCQ পরীক্ষা দাও।" : "আগে একটা MCQ পরীক্ষা দাও, তারপর আবার অনুশীলন করতে পারবে।" });
        return;
      }
      if (!selectedSubject) setSelectedSubject("জমা প্রশ্ন");
      setQuestions(set);
      setAnswers(new Array(set.length).fill(-1));
      setCurrentIdx(0);
      setTimeLeft(duration * 60);
      setStage("exam");
    } catch {
      toast({ title: "জমা প্রশ্ন আনা যায়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setRepracticeLoading(false);
    }
  };

  const selectAnswer = (optIdx: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIdx] = optIdx;
    setAnswers(newAnswers);
  };

  const finishExam = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const totalDur = duration * 60 - timeLeft;
    const correct = answers.reduce((acc, a, i) => a === questions[i]?.correctIndex ? acc + 1 : acc, 0);
    const wrong = answers.filter((a, i) => a !== -1 && a !== questions[i]?.correctIndex).length;
    const skipped = answers.filter(a => a === -1).length;
    const record: ExamRecord = {
      id: `exam_${Date.now()}`,
      subject: selectedSubject,
      chapter: selectedChapter || undefined,
      total: questions.length,
      correct,
      wrong,
      skipped,
      percent: questions.length ? Math.round((correct / questions.length) * 100) : 0,
      durationSec: Math.max(0, totalDur),
      takenAt: Date.now(),
      questions: questions.map((q, i) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        userIndex: answers[i] ?? -1,
        explanation: q.explanation,
      })),
    };
    saveExamRecord(record);
    if (user) {
      void saveExamAttempt(record).catch(() => toast({ title: "অ্যাকাউন্টে সংরক্ষণ হয়নি", description: "এই ফোনে রাখা আছে; ইন্টারনেট ফিরলে আবার পরীক্ষা দিয়ে দেখো।", variant: "destructive" }));
    }
    setSavedRecord(record);
    setStage("result");
  };

  const handleDownloadPdf = async () => {
    if (!savedRecord) return;
    setDownloadingPdf(true);
    try {
      const name = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "SSC শিক্ষার্থী";
      await generateExamReportPDF(savedRecord, name);
      toast({ title: "✅ PDF ডাউনলোড হয়েছে", description: "তোমার রিপোর্ট সেভ হয়েছে।" });
    } catch (e) {
      toast({ title: "PDF তৈরি করতে সমস্যা", variant: "destructive" });
    }
    setDownloadingPdf(false);
  };

  const score = answers.reduce((acc, a, i) => a === questions[i]?.correctIndex ? acc + 1 : acc, 0);
  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // ===== SETUP =====
  if (stage === "setup") {
    return (
      <AppLayout>
        <div className="gradient-hero px-5 pt-7 pb-7 rounded-b-3xl">
          <button onClick={() => navigate(-1)} className="text-primary-foreground mb-3">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-primary-foreground">📝 {isDaily ? "Daily Quiz" : "Exam Mode"}</h1>
          <p className="text-xs text-primary-foreground/80 mt-1">
            টাইমার সহ MCQ পরীক্ষা — সাথে সাথে রেজাল্ট ও Made Easy ব্যাখ্যা
          </p>
        </div>

        <div className="px-5 -mt-3 space-y-4 pb-4">
          {setupStep !== "book" && <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-card"><StudyPathBar steps={[{ label: "সব বই", onClick: () => setSetupStep("book") }, ...(selectedSubject ? [{ label: selectedSubject, onClick: setupStep === "chapter" ? undefined : () => setSetupStep("chapter") }] : []), ...(selectedChapter && setupStep !== "chapter" ? [{ label: selectedChapter, onClick: setupStep === "topic" ? undefined : () => setSetupStep("topic") }] : []), ...(setupStep === "settings" ? [{ label: selectedTopic || (selectedChapter ? "পুরো অধ্যায়" : "সব অধ্যায়") }] : [])]} /></div>}

          {setupStep === "book" && <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <div><h2 className="text-sm font-bold">বই বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{studentClass ? `Class ${studentClass} · যে বইয়ের পরীক্ষা দেবে সেটাতে চাপ দাও` : "Profile-এ Class নির্বাচন করলে তোমার বই দেখাবে"}</p></div>
            {books.length > 0 ? <BookLogoGrid books={books} studentClass={studentClass} onSelect={(book) => chooseBook(book.title)} /> : <p className="py-4 text-xs text-muted-foreground">{user ? "এই Class-এর প্রকাশিত বই পাওয়া যায়নি।" : "বই দেখতে আগে লগইন করো।"}</p>}
            <Button type="button" variant="outline" onClick={() => void startSavedPractice()} disabled={repracticeLoading} className="w-full rounded-xl">
              {repracticeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              জমা প্রশ্ন দিয়ে আবার অনুশীলন (ভুলগুলো আগে)
            </Button>
          </section>}

          {setupStep === "chapter" && <section className="space-y-3">
            <div><h2 className="text-sm font-bold">অধ্যায় বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{chapterSource === "syllabus" ? "অধ্যায়ের তালিকা SSC সিলেবাস নির্দেশিকা থেকে" : chapterSource === "published" ? "প্রকাশিত ও যাচাইকৃত অধ্যায়" : "এই বইয়ের অধ্যায় এখনো যোগ হয়নি; পুরো বই থেকে পরীক্ষা দিতে পারো"}</p></div>
            {chaptersLoading ? <p role="status" className="text-xs text-muted-foreground">অধ্যায় লোড হচ্ছে…</p> : <ChoiceList label="অধ্যায়" onSelect={(key) => chooseChapter(key === "__all" ? "" : key)} items={[{ key: "__all", title: "সব অধ্যায়", hint: "পুরো বই থেকে প্রশ্ন" }, ...bookChapters.map((chapter) => ({ key: chapter.title, title: chapter.title, hint: chapter.topics.length ? `${chapter.topics.length}টি টপিক` : undefined }))]} />}
          </section>}

          {setupStep === "topic" && <section className="space-y-3">
            <div><h2 className="text-sm font-bold">টপিক বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{selectedChapter}</p></div>
            <ChoiceList label="টপিক" onSelect={(key) => chooseTopic(key === "__whole" ? "" : key)} items={[{ key: "__whole", title: "পুরো অধ্যায়", hint: "এই অধ্যায়ের সব টপিক থেকে" }, ...chapterTopics.map((topic) => ({ key: topic, title: topic }))]} />
            <form className="space-y-1.5 rounded-lg border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); if (customTopic.trim()) chooseTopic(customTopic.trim()); }}>
              <label htmlFor="exam-topic" className="text-xs font-semibold text-muted-foreground">নিজের টপিক লিখো</label>
              <div className="flex gap-2"><Input id="exam-topic" value={customTopic} maxLength={200} onChange={(event) => setCustomTopic(event.target.value)} placeholder="যেমন: উদ্ভিদের খাদ্য তৈরি" /><Button type="submit" disabled={!customTopic.trim()}>এই টপিক</Button></div>
            </form>
          </section>}

          {setupStep === "settings" && <div className="bg-card rounded-2xl p-5 shadow-card space-y-4 border border-border">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">প্রশ্নের ধরন</label>
                <Select value={questionType} onValueChange={(value) => setQuestionType(value as QuestionType)}>
                  <SelectTrigger aria-label="প্রশ্নের ধরন বেছে নাও"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcq">MCQ · সময়সহ পরীক্ষা</SelectItem>
                    <SelectItem value="cq">CQ · সৃজনশীল অনুশীলন</SelectItem>
                    <SelectItem value="sq">SQ · সংক্ষিপ্ত প্রশ্ন</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">কঠিনতার স্তর</label>
                <Select value={difficulty} onValueChange={(value) => setDifficulty(value as Difficulty)}>
                  <SelectTrigger aria-label="কঠিনতা বেছে নাও"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">সহজ</SelectItem>
                    <SelectItem value="medium">মাঝারি</SelectItem>
                    <SelectItem value="hard">কঠিন</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">প্রশ্নের ধরন</label>
                <Select value={questionPattern} onValueChange={(value) => setQuestionPattern(value as QuestionPattern)}>
                  <SelectTrigger aria-label="প্রশ্নের pattern বেছে নাও"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="syllabus">সিলেবাসভিত্তিক অনুশীলন</SelectItem>
                    <SelectItem value="board-style">বোর্ড-ধাঁচের অনুশীলন · আসল প্রশ্ন নয়</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {generationError && <p role="alert" className="border-y border-destructive/30 py-2 text-xs text-destructive">{generationError}</p>}

            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">প্রশ্ন সংখ্যা: {count}</label>
              <div className="grid grid-cols-4 gap-2">
                {[10, 25, 50, 100].map(n => (
                  <button key={n} onClick={() => { setCount(n); setDuration(n); }}
                    className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                      count === n ? "gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
                    }`}>{n}</button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">সময় (মিনিট): {duration}</label>
              <input type="range" min={5} max={120} value={duration} onChange={(e) => setDuration(+e.target.value)}
                className="w-full accent-primary" />
            </div>

            <button onClick={startExam} disabled={!selectedSubject}
              className="w-full py-3 rounded-xl font-bold text-sm gradient-primary text-primary-foreground shadow-elevated disabled:opacity-50">
              🚀 {questionType === "mcq" ? "MCQ পরীক্ষা শুরু করো" : "উত্তরসহ অনুশীলন তৈরি করো"}
            </button>
            <Button type="button" variant="outline" onClick={() => void startSavedPractice()} disabled={repracticeLoading} className="w-full rounded-xl">
              {repracticeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              জমা প্রশ্ন দিয়ে আবার অনুশীলন (ভুলগুলো আগে)
            </Button>
            <p className="text-[10px] leading-relaxed text-muted-foreground">AI-তৈরি অনুশীলনী; যাচাইকৃত প্রকাশিত প্রশ্ন বা আসল বোর্ড প্রশ্ন নয়।</p>
          </div>}
        </div>
      </AppLayout>
    );
  }

  // ===== LOADING =====
  if (stage === "loading") {
    return (
      <AppLayout>
        <div className="min-h-[80vh] flex flex-col items-center justify-center gap-4 px-6">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <p className="text-sm font-semibold text-foreground">AI প্রশ্ন তৈরি করছে...</p>
          <p className="text-xs text-muted-foreground text-center">কয়েক সেকেন্ড অপেক্ষা করো 🎯</p>
        </div>
      </AppLayout>
    );
  }

  // ===== EXAM =====
  if (stage === "exam") {
    const q = questions[currentIdx];
    const lowTime = timeLeft < 60;
    return (
      <AppLayout>
        <div className="sticky top-0 z-20 bg-background border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="text-xs font-semibold text-muted-foreground">
            প্রশ্ন {currentIdx + 1} / {questions.length}
          </div>
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            lowTime ? "bg-destructive/10 text-destructive animate-pulse" : "bg-primary/10 text-primary"
          }`}>
            <Clock className="w-3.5 h-3.5" /> {fmtTime(timeLeft)}
          </div>
        </div>

        <div className="px-4 py-4">
          {(historyNotice || historyWarning) && <div className="mb-3 space-y-1 text-xs text-muted-foreground" role="status">{historyNotice && <p>{historyNotice}</p>}{historyWarning && <p>{historyWarning}</p>}</div>}
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-4">
            <div className="h-full gradient-primary transition-all"
              style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
          </div>

          <motion.div key={currentIdx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="bg-card rounded-2xl p-4 shadow-card border border-border mb-4">
            <SafeMarkdown className="text-sm font-semibold text-foreground leading-relaxed">{q.question}</SafeMarkdown>
          </motion.div>

          <div className="space-y-2.5">
            {q.options.map((opt, i) => {
              const selected = answers[currentIdx] === i;
              const labels = ["ক", "খ", "গ", "ঘ"];
              return (
                <button key={i} onClick={() => selectAnswer(i)}
                  className={`w-full p-3 rounded-xl border-2 text-left flex items-center gap-3 transition-all ${
                    selected ? "border-primary bg-primary/10" : "border-border bg-card"
                  }`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    selected ? "gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
                  }`}>{labels[i]}</div>
                  <SafeMarkdown className="min-w-0 flex-1 text-sm text-foreground">{opt}</SafeMarkdown>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 mt-5">
            <button onClick={() => setCurrentIdx(i => Math.max(0, i - 1))} disabled={currentIdx === 0}
              className="flex-1 py-3 rounded-xl bg-secondary text-foreground text-sm font-semibold disabled:opacity-40">
              ← আগের
            </button>
            {currentIdx < questions.length - 1 ? (
              <button onClick={() => setCurrentIdx(i => i + 1)}
                className="flex-1 py-3 rounded-xl gradient-primary text-primary-foreground text-sm font-semibold">
                পরের →
              </button>
            ) : (
              <button onClick={finishExam}
                className="flex-1 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold">
                ✓ জমা দাও
              </button>
            )}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (stage === "practice") {
    return <AppLayout>
      <header className="gradient-hero px-5 py-6">
        <h1 className="text-lg font-bold text-primary-foreground">{questionType === "cq" ? "সৃজনশীল অনুশীলন" : "সংক্ষিপ্ত প্রশ্ন অনুশীলন"}</h1>
        <p className="mt-1 text-xs text-primary-foreground/85">{selectedSubject}{selectedChapter ? ` · ${selectedChapter}` : ""}{selectedTopic.trim() ? ` · ${selectedTopic.trim()}` : ""} · AI অনুশীলনী</p>
      </header>
      <main className="mx-auto max-w-3xl space-y-3 px-4 py-5 pb-24">
        {(historyNotice || historyWarning) && <div role="status" className="space-y-1 border-y border-border py-2 text-xs text-muted-foreground">{historyNotice && <p>{historyNotice}</p>}{historyWarning && <p>{historyWarning}</p>}</div>}
        <div className="flex justify-end"><Button type="button" size="sm" variant="outline" onClick={() => setShowPracticeAnswers((visible) => !visible)}>{showPracticeAnswers ? "উত্তর লুকাও" : "সব উত্তর দেখাও"}</Button></div>
        {practiceQuestions.map((question, index) => <article key={`${index}-${question.question}`} className="space-y-3 border-b border-border py-4">
          <SafeMarkdown className="text-sm font-semibold text-foreground">{`${index + 1}. ${question.question}`}</SafeMarkdown>
          {showPracticeAnswers && <div className="space-y-2 border-l-2 border-primary pl-3 text-xs leading-relaxed"><strong>নমুনা উত্তর:</strong><SafeMarkdown>{question.modelAnswer}</SafeMarkdown><SafeMarkdown className="text-muted-foreground">{question.explanation}</SafeMarkdown></div>}
        </article>)}
        <Button type="button" variant="outline" onClick={() => setStage("setup")}><ArrowLeft className="h-4 w-4" /> নতুন অনুশীলন</Button>
      </main>
    </AppLayout>;
  }

  if (stage === "repeatReview") {
    return <AppLayout>
      <header className="gradient-hero px-5 py-6">
        <h1 className="text-lg font-bold text-primary-foreground">নতুন প্রশ্ন পাওয়া যায়নি</h1>
        <p className="mt-1 text-xs text-primary-foreground/85">{selectedSubject}{selectedChapter ? ` · ${selectedChapter}` : ""} · শুধু রিভিশন</p>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-24">
        <p role="status" className="border-y border-border py-3 text-xs text-muted-foreground">{historyNotice}</p>
        {repeatReviewQuestions.map((question, index) => <article key={`${index}-${question.question}`} className="space-y-2 border-b border-border py-3">
          <SafeMarkdown className="text-sm font-semibold">{`${index + 1}. ${question.question}`}</SafeMarkdown>
          {"options" in question ? <><div className="space-y-1 text-xs text-muted-foreground">{question.options.map((option, optionIndex) => <SafeMarkdown key={optionIndex} className={optionIndex === question.correctIndex ? "font-semibold text-primary" : ""}>{`${optionIndex + 1}. ${option}`}</SafeMarkdown>)}</div><SafeMarkdown className="text-xs">{question.explanation}</SafeMarkdown></> : <><strong className="text-xs">নমুনা উত্তর:</strong><SafeMarkdown className="text-xs">{question.modelAnswer}</SafeMarkdown><SafeMarkdown className="text-xs text-muted-foreground">{question.explanation}</SafeMarkdown></>}
        </article>)}
        <Button type="button" variant="outline" onClick={() => setStage("setup")}><ArrowLeft className="h-4 w-4" /> অন্য বিষয় বা অধ্যায় বেছে নাও</Button>
      </main>
    </AppLayout>;
  }

  // ===== RESULT =====
  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-8 rounded-b-3xl text-center">
        <Trophy className="w-12 h-12 text-primary-foreground mx-auto mb-2" />
        <h1 className="text-xl font-bold text-primary-foreground">পরীক্ষা শেষ! 🎉</h1>
        <div className="mt-4 inline-block bg-primary-foreground/20 backdrop-blur rounded-2xl px-5 py-3">
          <p className="text-3xl font-bold text-primary-foreground">{score}/{questions.length}</p>
          <p className="text-xs text-primary-foreground/90 mt-0.5">{percent}% accuracy</p>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-3 pb-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-emerald-500/10 rounded-xl p-3 text-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
            <p className="text-base font-bold text-emerald-600">{score}</p>
            <p className="text-[9px] text-muted-foreground">সঠিক</p>
          </div>
          <div className="bg-red-500/10 rounded-xl p-3 text-center">
            <XCircle className="w-4 h-4 text-red-500 mx-auto mb-1" />
            <p className="text-base font-bold text-red-500">{answers.filter((a, i) => a !== -1 && a !== questions[i]?.correctIndex).length}</p>
            <p className="text-[9px] text-muted-foreground">ভুল</p>
          </div>
          <div className="bg-muted rounded-xl p-3 text-center">
            <p className="text-base font-bold text-muted-foreground mt-1">{answers.filter(a => a === -1).length}</p>
            <p className="text-[9px] text-muted-foreground">ছেড়েছ</p>
          </div>
        </div>

        <button onClick={handleDownloadPdf} disabled={downloadingPdf}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60">
          {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {downloadingPdf ? "PDF তৈরি হচ্ছে..." : "📄 PDF রিপোর্ট ডাউনলোড করো"}
        </button>

        <div className="flex gap-2">
          <button onClick={() => { setStage("setup"); setQuestions([]); setAnswers([]); setSavedRecord(null); }}
            className="flex-1 py-2.5 rounded-xl bg-secondary text-foreground text-sm font-semibold flex items-center justify-center gap-1">
            <RotateCcw className="w-4 h-4" /> আবার
          </button>
          <button onClick={() => navigate("/")}
            className="flex-1 py-2.5 rounded-xl gradient-primary text-primary-foreground text-sm font-semibold">
            🏠 হোম
          </button>
        </div>

        <h3 className="text-sm font-bold text-foreground pt-3">📘 উত্তরমালা ও ব্যাখ্যা</h3>

        {questions.map((q, i) => {
          const userAns = answers[i];
          const correct = userAns === q.correctIndex;
          const labels = ["ক", "খ", "গ", "ঘ"];
          return (
            <div key={i} className="bg-card rounded-xl p-3 shadow-card border border-border space-y-2">
              <div className="flex items-start gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  correct ? "bg-emerald-500/20 text-emerald-700" : "bg-red-500/20 text-red-600"
                }`}>{i + 1}</span>
                <SafeMarkdown className="min-w-0 flex-1 text-xs font-semibold text-foreground">{q.question}</SafeMarkdown>
              </div>
              <div className="space-y-1 ml-1">
                {q.options.map((opt, oi) => (
                  <div key={oi} className={`text-[11px] px-2 py-1 rounded flex items-center gap-2 ${
                    oi === q.correctIndex ? "bg-emerald-500/10 text-emerald-700 font-semibold" :
                    oi === userAns ? "bg-red-500/10 text-red-600" : "text-muted-foreground"
                  }`}>
                    <span className="font-bold">{labels[oi]})</span> {opt}
                    {oi === q.correctIndex && <CheckCircle2 className="w-3 h-3 ml-auto" />}
                    {oi === userAns && oi !== q.correctIndex && <XCircle className="w-3 h-3 ml-auto" />}
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-foreground bg-secondary rounded-lg p-2">
                <span className="font-bold text-primary">💡 ব্যাখ্যা:</span><SafeMarkdown>{q.explanation}</SafeMarkdown>
              </div>
            </div>
          );
        })}
      </div>
    </AppLayout>
  );
};

export default ExamPage;
