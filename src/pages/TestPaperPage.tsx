import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, FileSearch, Loader2, Search, Sparkles, ZoomIn, ZoomOut } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import AnswerActions from "@/components/AnswerActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { supabase } from "@/integrations/supabase/client";
import { isQuestionBankYear, isVerifiedOfficialQuestionSource } from "@/lib/questionBankRules";
import type { AppContentRow, ContentQuestion } from "@/lib/adminContent";

const PAGE_SIZE = 8;

const textValue = (value: unknown): string => typeof value === "string" || typeof value === "number" ? String(value).trim() : "";

const questionRows = (row: AppContentRow): ContentQuestion[] => Array.isArray(row.payload.questions)
  ? row.payload.questions.filter((question) => question && typeof question.q === "string" && question.q.trim().length > 0)
  : [];

const sourceKey = (row: AppContentRow) => `${textValue(row.payload.source).toLowerCase()}|${textValue(row.payload.board)}`;

const sourceLabel = (row: AppContentRow) => {
  const source = textValue(row.payload.source).toLowerCase();
  const board = textValue(row.payload.board);
  if (source === "board") return board ? `${board} বোর্ড` : "বোর্ড";
  if (source === "school") return board ? `স্কুল · ${board}` : "স্কুল / কলেজ";
  if (source === "cadet") return "ক্যাডেট প্রশ্ন";
  if (source === "cadet_college") return "ক্যাডেট কলেজ";
  return "প্রকাশিত প্রশ্ন";
};

const safeQuestions = (row: AppContentRow) => questionRows(row).map((question) => ({
  question: question.q.trim(),
  answer: typeof question.answer === "string" ? question.answer.trim() : "",
  explanation: typeof question.explanation === "string" ? question.explanation.trim() : "",
}));

export default function TestPaperPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { studentClass, books, loading: libraryLoading, error: libraryError } = useSchoolLibrary();
  const [selectedBookId, setSelectedBookId] = useState("");
  const [paperRows, setPaperRows] = useState<AppContentRow[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [paperError, setPaperError] = useState("");
  const [selectedSourceKey, setSelectedSourceKey] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryYear, setSummaryYear] = useState("");
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  const selectedBook = books.find((book) => book.id === selectedBookId);
  const verifiedPapers = useMemo(() => paperRows.filter((row) => {
    const year = textValue(row.payload.year);
    return isVerifiedOfficialQuestionSource(row.payload) && isQuestionBankYear(year) && questionRows(row).length > 0;
  }), [paperRows]);
  const sources = useMemo(() => {
    const seen = new Set<string>();
    return verifiedPapers.filter((row) => {
      const key = sourceKey(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [verifiedPapers]);
  const sourcePapers = useMemo(() => verifiedPapers.filter((row) => sourceKey(row) === selectedSourceKey), [selectedSourceKey, verifiedPapers]);
  const availableYears = useMemo(() => [...new Set(sourcePapers.map((row) => textValue(row.payload.year)).filter(isQuestionBankYear))].sort((a, b) => Number(b) - Number(a)), [sourcePapers]);
  const matchingPapers = useMemo(() => sourcePapers.filter((row) => textValue(row.payload.year) === selectedYear), [selectedYear, sourcePapers]);
  const selectedPaper = matchingPapers.find((row) => row.id === selectedPaperId) ?? matchingPapers[0] ?? null;
  const filteredQuestions = useMemo(() => selectedPaper
    ? safeQuestions(selectedPaper).filter((question) => question.question.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    : [], [search, selectedPaper]);
  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const visibleQuestions = filteredQuestions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const summaryPapers = sourcePapers.filter((row) => textValue(row.payload.year) === summaryYear);

  useEffect(() => {
    if (!selectedBook) {
      setPaperRows([]);
      setSelectedSourceKey("");
      setSelectedYear("");
      setSelectedPaperId("");
      return;
    }
    let active = true;
    setLoadingPapers(true);
    setPaperError("");
    setPaperRows([]);
    setSelectedSourceKey("");
    setSelectedYear("");
    setSelectedPaperId("");
    setSummary("");
    setSummaryError("");
    void (async () => {
      try {
        const { data, error } = await supabase.rpc("get_my_school_content", { _kind: "question_bank", _book_id: selectedBook.id });
        if (!active) return;
        if (error) {
          setPaperError("প্রকাশিত প্রশ্নপত্র আনা যায়নি। আবার চেষ্টা করো।");
          return;
        }
        const rows = (data ?? []) as unknown as AppContentRow[];
        setPaperRows(rows);
        const eligible = rows.filter((row) => isVerifiedOfficialQuestionSource(row.payload) && isQuestionBankYear(textValue(row.payload.year)) && questionRows(row).length > 0);
        const first = eligible[0];
        if (first) {
          const firstYear = textValue(first.payload.year);
          setSelectedSourceKey(sourceKey(first));
          setSelectedYear(firstYear);
          setSummaryYear(firstYear);
          setSelectedPaperId(first.id);
        }
      } catch {
        if (active) setPaperError("প্রকাশিত প্রশ্নপত্র আনা যায়নি। আবার চেষ্টা করো।");
      } finally {
        if (active) setLoadingPapers(false);
      }
    })();
    return () => { active = false; };
  }, [selectedBook?.id]);

  useEffect(() => { setPage(0); }, [search, selectedPaperId, selectedYear]);

  const chooseSource = (value: string) => {
    const first = verifiedPapers.find((row) => sourceKey(row) === value);
    const year = first ? textValue(first.payload.year) : "";
    setSelectedSourceKey(value);
    setSelectedYear(year);
    setSummaryYear(year);
    setSelectedPaperId(first?.id ?? "");
    setSummary("");
    setSummaryError("");
  };

  const downloadPaper = () => {
    if (!selectedPaper || selectedPaper.payload.downloadAllowed !== true) return;
    const content = safeQuestions(selectedPaper).map((item, index) => `${index + 1}. ${item.question}${item.answer ? `\nউত্তর: ${item.answer}` : ""}`).join("\n\n");
    const blobUrl = URL.createObjectURL(new Blob([`${selectedPaper.title}\n${content}`], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `${selectedPaper.title}.txt`;
    link.click();
    URL.revokeObjectURL(blobUrl);
  };

  const generateSummary = async () => {
    const questions = summaryPapers.flatMap((row) => safeQuestions(row).map((item) => ({ question: item.question, answer: item.answer, source: `${row.title} · ${sourceLabel(row)} · ${summaryYear}` })));
    if (!questions.length) {
      setSummaryError("এই বছর ও উৎসের জন্য যাচাইকৃত প্রশ্ন নেই; summary তৈরি করা যায়নি।");
      return;
    }
    setSummaryLoading(true);
    setSummaryError("");
    setSummary("");
    const prompt = `নিচের প্রশ্নগুলো প্রকাশিত ও যাচাইকৃত প্রশ্নপত্র থেকে এসেছে। শুধু এই উৎসগুলোর তথ্য বিশ্লেষণ করো; অনুপস্থিত তথ্য বা পুনরাবৃত্তির সংখ্যা বানিয়ে বলবে না।\nবিষয়: ${selectedBook?.title ?? ""}; ক্লাস: ${studentClass ?? ""}; বছর: ${summaryYear}.\n\nপ্রশ্ন ও উৎস:\n${JSON.stringify(questions)}\n\nবাংলায় সাজাও: (১) প্রশ্নপত্রে বাস্তবে যে বিষয়গুলো এসেছে, (২) একই ধরনের প্রশ্নের pattern—প্রমাণ থাকলে উল্লেখ করো, (৩) অধ্যায় অনুযায়ী প্রশ্ন, (৪) revision-এর জন্য AI-তৈরি অনুশীলনী আলাদা label-সহ। প্রতিটি উৎসের title, board/source এবং year উল্লেখ করো। AI অনুশীলনীকে আসল প্রশ্ন বলবে না এবং ভবিষ্যৎ পরীক্ষায় আসার নিশ্চয়তা দেবে না.`;
    try {
      const { data, error } = await supabase.functions.invoke<unknown>("chat", {
        body: { mode: "ask", messages: [{ role: "user", content: prompt }], message: prompt, requestId: crypto.randomUUID(), jsonResponse: true },
      });
      if (error) throw error;
      const content = typeof data === "object" && data !== null && "content" in data && typeof data.content === "string" ? data.content.trim() : "";
      if (!content) throw new Error("summary_unavailable");
      setSummary(content);
    } catch {
      setSummaryError("AI summary তৈরি হয়নি। অনুরোধের সীমা বা সংযোগের কারণে পরে আবার চেষ্টা করো।");
    } finally {
      setSummaryLoading(false);
    }
  };

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">প্রকাশিত ও যাচাইকৃত কনটেন্ট</p><h1 className="text-lg font-bold text-primary-foreground">Test Paper</h1></div>
      <FileSearch className="ml-auto h-5 w-5 text-primary-foreground" />
    </header>

    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-28 sm:px-6">
      {!user ? <section className="space-y-3 border-y border-border py-5"><p className="text-sm font-semibold">Test Paper দেখতে Sign in করো।</p><Button type="button" onClick={() => navigate("/auth")}>Sign in</Button></section> : libraryLoading ? <p role="status" className="border-y border-border py-4 text-sm text-muted-foreground">বিষয় লোড হচ্ছে…</p> : libraryError ? <p role="alert" className="border-y border-border py-4 text-sm text-destructive">{libraryError}</p> : !studentClass ? <section className="space-y-3 border-y border-border py-5"><p className="text-sm">প্রকাশিত বিষয় দেখতে Profile-এ Class নির্বাচন করো।</p><Button type="button" variant="outline" onClick={() => navigate("/profile")}>Profile খুলে Class নির্বাচন</Button></section> : <>
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3 border-b border-border pb-2"><div><h2 className="text-sm font-bold">১ · বিষয় বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">Class {studentClass} · প্রকাশিত বই থেকে</p></div><span className="text-xs tabular-nums text-muted-foreground">{books.length}টি বিষয়</span></div>
          {selectedBook ? <div className="flex items-center justify-between gap-3 border-b border-border py-3"><p className="min-w-0 text-sm font-bold text-foreground">{selectedBook.title}</p><Button type="button" size="sm" variant="outline" onClick={() => setSelectedBookId("")}>বিষয় বদলাও</Button></div> : books.length === 0 ? <p className="py-4 text-xs text-muted-foreground">এই Class-এর প্রকাশিত বই নেই।</p> : <ol className="grid gap-2 sm:grid-cols-2">
            {books.map((book, index) => <li key={book.id}><Button type="button" variant={selectedBookId === book.id ? "default" : "outline"} aria-label={`বিষয় ${index + 1}: ${book.title}`} aria-pressed={selectedBookId === book.id} onClick={() => { setSelectedBookId(book.id); setSearch(""); setSummaryOpen(false); }} className="h-auto min-h-11 w-full justify-start whitespace-normal text-left"><span className="mr-2 tabular-nums text-muted-foreground">{index + 1}.</span>{book.title}</Button></li>)}
          </ol>}
        </section>

        {selectedBook && <section className="space-y-4 border-t border-border pt-5">
          <div><h2 className="text-sm font-bold">২ · বোর্ড / উৎস ও বছর</h2><p className="mt-1 text-[11px] text-muted-foreground">শুধু Admin-প্রকাশিত যাচাইকৃত প্রশ্নপত্র দেখানো হয়।</p></div>
          {loadingPapers ? <p role="status" className="py-3 text-xs text-muted-foreground">প্রশ্নপত্র খোঁজা হচ্ছে…</p> : paperError ? <p role="alert" className="py-3 text-xs text-destructive">{paperError}</p> : verifiedPapers.length === 0 ? <div className="space-y-3 border-y border-border py-4"><p className="text-sm font-semibold">এই বিষয়ে এখনো যাচাইকৃত Test Paper প্রকাশিত হয়নি।</p><p className="text-xs text-muted-foreground">এখানে কোনো বানানো বোর্ড প্রশ্ন দেখানো হবে না। আলাদা AI অনুশীলনী তৈরি করতে পারো।</p><Button type="button" variant="outline" onClick={() => navigate(`/exam?subject=${encodeURIComponent(selectedBook.title)}`)}>AI অনুশীলনী তৈরি</Button></div> : <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">বোর্ড / প্রকাশিত উৎস</label><Select value={selectedSourceKey} onValueChange={chooseSource}><SelectTrigger aria-label="বোর্ড বা উৎস বেছে নাও"><SelectValue placeholder="উৎস বেছে নাও" /></SelectTrigger><SelectContent>{sources.map((row) => <SelectItem key={sourceKey(row)} value={sourceKey(row)}>{sourceLabel(row)}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">বছর</label><Select value={selectedYear} onValueChange={(value) => { setSelectedYear(value); setSummaryYear(value); setSelectedPaperId(""); setSummary(""); }}><SelectTrigger aria-label="প্রশ্নপত্রের বছর বেছে নাও"><SelectValue placeholder="বছর বেছে নাও" /></SelectTrigger><SelectContent>{availableYears.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent></Select></div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-3">
              <Button type="button" variant="outline" size="sm" disabled={matchingPapers.length === 0} onClick={() => { setSummaryOpen((open) => !open); setSummaryError(""); }}><Sparkles className="h-4 w-4" />SUMMARIZE</Button>
              <span className="text-[10px] text-muted-foreground">প্রকাশিত উৎসের বাইরে কোনো ঐতিহাসিক দাবি নয়</span>
            </div>

            {summaryOpen && <section className="space-y-3 border-b border-border pb-4" aria-label="Question paper summary">
              <h3 className="text-sm font-bold">বছর বেছে AI summary তৈরি করো</h3>
              <div className="flex flex-wrap items-end gap-2"><div className="min-w-32 flex-1 space-y-1.5"><label className="text-xs text-muted-foreground">বছর</label><Select value={summaryYear} onValueChange={setSummaryYear}><SelectTrigger aria-label="Summary-এর বছর"><SelectValue placeholder="বছর বেছে নাও" /></SelectTrigger><SelectContent>{availableYears.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent></Select></div><Button type="button" disabled={summaryLoading || !summaryYear || summaryPapers.length === 0} onClick={() => void generateSummary()}>{summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Generate</Button></div>
              {summaryError && <p role="alert" className="text-xs text-destructive">{summaryError}</p>}
              {summary && <div className="space-y-3 border-y border-border py-4"><div><p className="text-sm font-extrabold">999+ IMPORTANT — AI ANALYZED</p><p className="mt-1 text-[10px] text-muted-foreground">এটি AI-র বিশ্লেষণ, পরীক্ষায় আসার নিশ্চয়তা নয়।</p></div><SafeMarkdown>{summary}</SafeMarkdown><AnswerActions content={summary} source="Test Paper AI বিশ্লেষণ" questionType="999+ Important" /><p className="text-[10px] text-muted-foreground">উৎস: {summaryPapers.map((row) => `${row.title} · ${sourceLabel(row)} · ${summaryYear}`).join("; ")}</p></div>}
            </section>}

            {selectedPaper && <section className="space-y-3" aria-label="প্রশ্নপত্র viewer">
              {matchingPapers.length > 1 && <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">প্রশ্নপত্র</label><Select value={selectedPaper.id} onValueChange={setSelectedPaperId}><SelectTrigger aria-label="প্রশ্নপত্র বেছে নাও"><SelectValue /></SelectTrigger><SelectContent>{matchingPapers.map((row) => <SelectItem key={row.id} value={row.id}>{row.title}</SelectItem>)}</SelectContent></Select></div>}
              <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
                <label className="flex min-w-40 flex-1 items-center gap-2"><Search className="h-4 w-4 text-muted-foreground" /><Input aria-label="প্রশ্নপত্রে খুঁজো" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="প্রশ্ন খুঁজো…" /></label>
                <Button type="button" size="icon" variant="outline" aria-label="ছোট করে দেখো" title="ছোট করে দেখো" disabled={zoom === 0} onClick={() => setZoom((value) => Math.max(0, value - 1))}><ZoomOut className="h-4 w-4" /></Button>
                <Button type="button" size="icon" variant="outline" aria-label="বড় করে দেখো" title="বড় করে দেখো" disabled={zoom === 2} onClick={() => setZoom((value) => Math.min(2, value + 1))}><ZoomIn className="h-4 w-4" /></Button>
                {selectedPaper.payload.downloadAllowed === true && <Button type="button" size="icon" variant="outline" aria-label="অনুমোদিত প্রশ্নপত্র ডাউনলোড" title="ডাউনলোড" onClick={downloadPaper}><Download className="h-4 w-4" /></Button>}
              </div>
              <article className="mx-auto w-full max-w-3xl border border-border bg-card px-4 py-5 shadow-card sm:px-8 sm:py-8">
                <header className="mb-5 border-b border-border pb-4 text-center"><p className="text-[10px] uppercase text-muted-foreground">{sourceLabel(selectedPaper)} · {selectedYear}</p><h3 className="mt-2 text-base font-bold">{selectedPaper.title}</h3><p className="mt-1 text-xs text-muted-foreground">{selectedBook.title}</p></header>
                <div className={`space-y-5 leading-relaxed ${zoom === 0 ? "text-xs" : zoom === 1 ? "text-sm" : "text-base"}`}>
                  {visibleQuestions.map((question, index) => <section key={`${selectedPaper.id}-${page}-${index}`} className="space-y-2 border-b border-border pb-4"><p className="font-semibold">{page * PAGE_SIZE + index + 1}. {question.question}</p>{question.answer && <p><span className="font-semibold">উত্তর:</span> {question.answer}</p>}{question.explanation && <p className="text-muted-foreground">{question.explanation}</p>}</section>)}
                  {visibleQuestions.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">এই শব্দে কোনো প্রশ্ন মেলেনি।</p>}
                </div>
              </article>
              <div className="flex items-center justify-center gap-3"><Button type="button" size="icon" variant="outline" aria-label="আগের পৃষ্ঠা" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}><ChevronLeft className="h-4 w-4" /></Button><span className="text-xs tabular-nums text-muted-foreground">পৃষ্ঠা {page + 1} / {pageCount}</span><Button type="button" size="icon" variant="outline" aria-label="পরের পৃষ্ঠা" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}><ChevronRight className="h-4 w-4" /></Button></div>
            </section>}
          </>}
        </section>}
      </>}
    </main>
  </AppLayout>;
}