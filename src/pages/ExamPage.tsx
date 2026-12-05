import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowLeft, Loader2, Download } from "lucide-react";
import { subjects, chapters } from "@/data/sscData";
import AppLayout from "@/components/AppLayout";
import { saveExamRecord, type ExamRecord } from "@/lib/examHistory";
import { generateExamReportPDF } from "@/lib/pdfReport";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

const ExamPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const isDaily = searchParams.get("mode") === "daily";
  const { books, studentClass } = useSchoolLibrary();
  const [bookChapters, setBookChapters] = useState<string[]>([]);

  const [stage, setStage] = useState<"setup" | "loading" | "exam" | "result">("setup");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savedRecord, setSavedRecord] = useState<ExamRecord | null>(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedChapter, setSelectedChapter] = useState("");
  const [count, setCount] = useState(isDaily ? 10 : 25);
  const [duration, setDuration] = useState(isDaily ? 10 : 25); // minutes

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const availableChapters = bookChapters;
  useEffect(() => { setSelectedSubject(""); setSelectedChapter(""); }, [studentClass]);
  useEffect(() => {
    let active = true;
    setBookChapters([]);
    const book = books.find((item) => item.title === selectedSubject);
    if (!book) return;
    void supabase.from("school_book_sections").select("title").eq("book_id", book.id).eq("section_type", "chapter").eq("verified", true).eq("published", true).order("sort_order").then(({ data }) => { if (active) setBookChapters((data ?? []).map((item) => item.title)); });
    return () => { active = false; };
  }, [books, selectedSubject]);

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
    setStage("loading");

    const prompt = `তুমি Class ${studentClass}-এর উপযোগী AI অনুশীলন MCQ পরীক্ষার প্রশ্ন তৈরি করবে। বিষয়: ${selectedSubject}${selectedChapter ? `, অধ্যায়: ${selectedChapter}` : ""}। মোট ${count}টা MCQ দাও।

⚠️ গুরুত্বপূর্ণ: শুধুমাত্র valid JSON array ফেরত দাও, কোনো extra text/markdown ছাড়া। Format:
[
  {
    "question": "প্রশ্নের টেক্সট",
    "options": ["অপশন ১", "অপশন ২", "অপশন ৩", "অপশন ৪"],
    "correctIndex": 0,
    "explanation": "Made Easy স্টাইলে বিস্তারিত ব্যাখ্যা"
  }
]

correctIndex 0-3 এর মধ্যে। প্রতিটা প্রশ্ন Class ${studentClass}-এর উপযোগী, ভিন্ন ভিন্ন কঠিনতার; আসল বই বা বোর্ড প্রশ্ন বলে দাবি করবে না।`;

    try {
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

      // Extract JSON array
      const match = fullText.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("Invalid JSON");
      const parsed: Question[] = JSON.parse(match[0]);

      setQuestions(parsed.slice(0, count));
      setAnswers(new Array(parsed.length).fill(-1));
      setCurrentIdx(0);
      setTimeLeft(duration * 60);
      setStage("exam");
    } catch (err) {
      console.error(err);
      alert("প্রশ্ন লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করো।");
      setStage("setup");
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
          <div className="bg-card rounded-2xl p-5 shadow-card space-y-4 border border-border">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">বিষয়</label>
              <select value={selectedSubject} onChange={(e) => { setSelectedSubject(e.target.value); setSelectedChapter(""); }}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm">
                <option value="">বিষয় বাছাই করো...</option>
                {books.map(book => <option key={book.id} value={book.title}>{book.title}</option>)}
              </select>
            </div>

            {availableChapters.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">অধ্যায় (ঐচ্ছিক)</label>
                <select value={selectedChapter} onChange={(e) => setSelectedChapter(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm">
                  <option value="">সব অধ্যায়</option>
                  {availableChapters.map((c, i) => <option key={i} value={c}>{c}</option>)}
                </select>
              </div>
            )}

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
              🚀 পরীক্ষা শুরু করো
            </button>
          </div>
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
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-4">
            <div className="h-full gradient-primary transition-all"
              style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
          </div>

          <motion.div key={currentIdx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="bg-card rounded-2xl p-4 shadow-card border border-border mb-4">
            <p className="text-sm font-semibold text-foreground leading-relaxed">{q.question}</p>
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
                  <span className="text-sm text-foreground">{opt}</span>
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
                <p className="text-xs font-semibold text-foreground flex-1">{q.question}</p>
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
                <span className="font-bold text-primary">💡 ব্যাখ্যা:</span> {q.explanation}
              </div>
            </div>
          );
        })}
      </div>
    </AppLayout>
  );
};

export default ExamPage;
