import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Eye, FileSearch, Loader2, Search, Sparkles, ZoomIn, ZoomOut } from "lucide-react";
import BookLogoGrid from "@/components/BookLogoGrid";
import GuideLibrary from "@/components/GuideLibrary";
import SchoolBookLogo from "@/components/SchoolBookLogo";
import StudyPathBar from "@/components/StudyPathBar";
import AppLayout from "@/components/AppLayout";
import SafeMarkdown from "@/components/SafeMarkdown";
import PdfDocumentLibrary from "@/components/PdfDocumentLibrary";
import AnswerActions from "@/components/AnswerActions";
import { BrandedPdfPage, buildBrandedPdf } from "@/components/pdf/BrandedPdfPage";
import { downloadBlob } from "@/lib/certificateRender";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { supabase } from "@/integrations/supabase/client";
import { isQuestionBankYear, isVerifiedOfficialQuestionSource } from "@/lib/questionBankRules";
import { isGuideClass } from "@/lib/guideCatalog";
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
  const { studentClass, educationType, educationTypeChosen, books, loading: libraryLoading, error: libraryError } = useSchoolLibrary();
  const [params, setParams] = useSearchParams();
  const guideClass = isGuideClass(studentClass);
  const paperView = params.get("view") === "paper";
  const guideView = params.get("view") === "guide";
  const selectedBookId = params.get("book") ?? "";
  const setSelectedBookId = (id: string) => setParams((previous) => { const next = new URLSearchParams(previous); if (id) next.set("book", id); else next.delete("book"); return next; });
  const [paperRows, setPaperRows] = useState<AppContentRow[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [paperError, setPaperError] = useState("");
  const [selectedSourceKey, setSelectedSourceKey] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [search, setSearch] = useState("");
  const [zoom, setZoom] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryYear, setSummaryYear] = useState("");
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [brandedPreviewOpen, setBrandedPreviewOpen] = useState(false);
  const brandedPdfRef = useRef<HTMLDivElement>(null);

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
  const paperPages = useMemo(() => {
    const pages: typeof filteredQuestions[] = [];
    for (let index = 0; index < filteredQuestions.length; index += PAGE_SIZE) pages.push(filteredQuestions.slice(index, index + PAGE_SIZE));
    return pages;
  }, [filteredQuestions]);
  const brandedPaperPages = useMemo(() => {
    const questions = selectedPaper ? safeQuestions(selectedPaper) : [];
    const pages: typeof questions[] = [];
    const brandedPageSize = 4;
    for (let index = 0; index < questions.length; index += brandedPageSize) pages.push(questions.slice(index, index + brandedPageSize));
    return pages;
  }, [selectedPaper]);
  const summaryPapers = sourcePapers.filter((row) => textValue(row.payload.year) === summaryYear);

  useEffect(() => {
    if (!selectedBook || (guideClass && !paperView)) {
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
  }, [selectedBook?.id, guideClass, paperView]);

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

  const downloadPaper = async () => {
    if (!selectedPaper || selectedPaper.payload.downloadAllowed !== true) return;
    setBrandedPreviewOpen(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const blob = await buildBrandedPdf(brandedPdfRef.current);
      const safeTitle = selectedPaper.title.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 90) || "Test-Paper";
      downloadBlob(blob, `SSC-Master-AI-${safeTitle}-${selectedYear}.pdf`);
    } catch {
      setBrandedPreviewOpen(false);
      setPaperError("ব্র্যান্ডেড PDF তৈরি করা যায়নি। আবার চেষ্টা করো।");
    }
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

  if (studentClass && !educationTypeChosen) {
    return <AppLayout wide><main className="mx-auto max-w-3xl space-y-3 px-4 py-10"><h1 className="text-lg font-bold text-foreground">School/Madrasa বেছে নাও</h1><p className="text-sm text-muted-foreground">তোমার সংরক্ষিত শিক্ষাধারা অনুযায়ী Guide ও প্রশ্নপত্র দেখানো হবে।</p></main></AppLayout>;
  }

  if ((guideClass && !paperView) || guideView) {
    return <GuideLibrary studentClass={studentClass} educationType={educationType} books={books} loading={libraryLoading} error={libraryError} />;
  }

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-primary-foreground/70">প্রকাশিত ও যাচাইকৃত কনটেন্ট</p><h1 className="text-lg font-bold text-primary-foreground">Test Paper</h1></div>
      <Button type="button" size="sm" variant="secondary" onClick={() => navigate("/test-paper?view=guide")}>Guide / Made Easy</Button>
      <FileSearch className="h-5 w-5 shrink-0 text-primary-foreground" />
    </header>

    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-28 sm:px-6">
      {!user ? <section className="space-y-3 border-y border-border py-5"><p className="text-sm font-semibold">Test Paper দেখতে Sign in করো।</p><Button type="button" onClick={() => navigate("/auth")}>Sign in</Button></section> : libraryLoading ? <p role="status" className="border-y border-border py-4 text-sm text-muted-foreground">বিষয় লোড হচ্ছে…</p> : libraryError ? <p role="alert" className="border-y border-border py-4 text-sm text-destructive">{libraryError}</p> : !studentClass ? <section className="space-y-3 border-y border-border py-5"><p className="text-sm">প্রকাশিত বিষয় দেখতে Profile-এ Class নির্বাচন করো।</p><Button type="button" variant="outline" onClick={() => navigate("/profile")}>Profile খুলে Class নির্বাচন</Button></section> : <>
        {!selectedBook ? <section className="space-y-3">
          <div className="flex items-end justify-between gap-3 border-b border-border pb-2"><div><h2 className="text-sm font-bold">বই বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">Class {studentClass} · যে বইয়ের Test Paper দেখবে সেটাতে চাপ দাও</p></div><span className="text-xs tabular-nums text-muted-foreground">{books.length}টি বই</span></div>
          {books.length === 0 ? <p className="py-4 text-xs text-muted-foreground">এই Class-এর প্রকাশিত বই নেই।</p> : <BookLogoGrid books={books} studentClass={studentClass} onSelect={(book) => { setSelectedBookId(book.id); setSearch(""); setSummaryOpen(false); }} />}
        </section> : <section className="flex items-center gap-3 pb-1">
          <SchoolBookLogo title={selectedBook.title} studentClass={studentClass} className="h-20 w-16 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1"><StudyPathBar steps={[{ label: "সব বই", onClick: () => setSelectedBookId("") }, { label: selectedBook.title }]} /><p className="text-[11px] text-muted-foreground">Class {studentClass} · Test Paper</p></div>
          <Button type="button" size="sm" variant="outline" onClick={() => setSelectedBookId("")}>বই বদলাও</Button>
        </section>}

        {selectedBook && <PdfDocumentLibrary kind="board_paper" studentClass={studentClass} educationType={educationType} subject={selectedBook.title} />}

        {selectedBook && <section className="space-y-4 border-t border-border pt-5">
          <div><h2 className="text-sm font-bold">বোর্ড / উৎস ও বছর</h2><p className="mt-1 text-[11px] text-muted-foreground">শুধু Admin-প্রকাশিত যাচাইকৃত প্রশ্নপত্র দেখানো হয়।</p></div>
          {loadingPapers ? <p role="status" className="py-3 text-xs text-muted-foreground">প্রশ্নপত্র খোঁজা হচ্ছে…</p> : paperError ? <p role="alert" className="py-3 text-xs text-destructive">{paperError}</p> : verifiedPapers.length === 0 ? <div className="space-y-3 border-y border-border py-4"><p className="text-sm font-semibold">এই বিষয়ে এখনো যাচাইকৃত Test Paper প্রকাশিত হয়নি।</p><p className="text-xs text-muted-foreground">এখানে কোনো বানানো বোর্ড প্রশ্ন দেখানো হবে না। আলাদা AI অনুশীলনী তৈরি করতে পারো।</p><Button type="button" variant="outline" onClick={() => navigate(`/exam?subject=${encodeURIComponent(selectedBook.title)}`)}>AI অনুশীলনী তৈরি</Button></div> : <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">বোর্ড / প্রকাশিত উৎস</label><Select value={selectedSourceKey} onValueChange={chooseSource}><SelectTrigger aria-label="বোর্ড বা উৎস বেছে নাও"><SelectValue placeholder="উৎস বেছে নাও" /></SelectTrigger><SelectContent>{sources.map((row) => <SelectItem key={sourceKey(row)} value={sourceKey(row)}>{sourceLabel(row)}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">বছর</label><Select value={selectedYear} onValueChange={(value) => { setSelectedYear(value); setSummaryYear(value); setSelectedPaperId(""); setSummary(""); }}><SelectTrigger aria-label="প্রশ্নপত্রের বছর বেছে নাও"><SelectValue placeholder="বছর বেছে নাও" /></SelectTrigger><SelectContent>{availableYears.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent></Select></div>
            </div>

            {selectedPaper && <section className="space-y-3" aria-label="প্রশ্নপত্র viewer">
              {matchingPapers.length > 1 && <div className="space-y-1.5"><label className="text-xs font-semibold text-muted-foreground">প্রশ্নপত্র</label><Select value={selectedPaper.id} onValueChange={setSelectedPaperId}><SelectTrigger aria-label="প্রশ্নপত্র বেছে নাও"><SelectValue /></SelectTrigger><SelectContent>{matchingPapers.map((row) => <SelectItem key={row.id} value={row.id}>{row.title}</SelectItem>)}</SelectContent></Select></div>}
              <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
                <label className="flex min-w-40 flex-1 items-center gap-2"><Search className="h-4 w-4 text-muted-foreground" /><Input aria-label="প্রশ্নপত্রে খুঁজো" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="প্রশ্ন খুঁজো…" /></label>
                <Button type="button" size="icon" variant="outline" aria-label="ছোট করে দেখো" title="ছোট করে দেখো" disabled={zoom === 0} onClick={() => setZoom((value) => Math.max(0, value - 1))}><ZoomOut className="h-4 w-4" /></Button>
                <Button type="button" size="icon" variant="outline" aria-label="বড় করে দেখো" title="বড় করে দেখো" disabled={zoom === 2} onClick={() => setZoom((value) => Math.min(2, value + 1))}><ZoomIn className="h-4 w-4" /></Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setBrandedPreviewOpen((value) => !value)}><Eye className="h-4 w-4" />{brandedPreviewOpen ? "PDF Preview বন্ধ" : "Preview PDF"}</Button>
                {selectedPaper.payload.downloadAllowed === true && <Button type="button" size="sm" variant="outline" aria-label="অনুমোদিত প্রশ্নপত্র PDF ডাউনলোড" title="Download PDF" onClick={() => void downloadPaper()}><Download className="h-4 w-4" />Download PDF</Button>}
              </div>
              {brandedPreviewOpen && <section className="space-y-3" aria-label="SSC Master AI branded PDF preview">
                <div ref={brandedPdfRef} className="mx-auto w-full max-w-[800px] space-y-4">
                  {brandedPaperPages.map((questionsOnPage, pageIndex) => <BrandedPdfPage key={`${selectedPaper.id}-branded-${pageIndex}`} number={pageIndex + 1}>
                    <div style={{ borderBottom: "3px solid #1d4ed8", paddingBottom: 12, marginBottom: 18 }}>
                      <p style={{ color: "#1d4ed8", fontSize: 13, fontWeight: 800 }}>যাচাইকৃত প্রকাশিত প্রশ্নপত্র · {selectedYear}</p>
                      <h2 style={{ fontSize: 27, fontWeight: 800, marginTop: 8, lineHeight: 1.35 }}>{selectedPaper.title}</h2>
                      <p style={{ fontSize: 15, color: "#475569", marginTop: 6 }}>{selectedBook.title} · {sourceLabel(selectedPaper)} · Class {studentClass}</p>
                    </div>
                    <div style={{ fontSize: 17, lineHeight: 1.65, color: "#1e293b" }}>
                      {questionsOnPage.map((question, index) => <section key={index} style={{ borderBottom: "1px dashed #cbd5e1", padding: "9px 0" }}>
                        <p style={{ fontWeight: 700 }}>{pageIndex * 4 + index + 1}. {question.question}</p>
                        {question.answer && <p style={{ marginTop: 5 }}><b>উত্তর:</b> {question.answer}</p>}
                        {question.explanation && <p style={{ marginTop: 5, color: "#475569" }}><b>ব্যাখ্যা:</b> {question.explanation}</p>}
                      </section>)}
                    </div>
                  </BrandedPdfPage>)}
                </div>
                <p className="text-center text-xs text-muted-foreground">SSC Master AI-এর লেটারহেডে সাজানো যাচাইকৃত প্রশ্নপত্র। Download কেবল Admin অনুমোদিত পেপারের জন্য সক্রিয়।</p>
              </section>}
              <div className="space-y-5" aria-label="প্রশ্নপত্রের সব পৃষ্ঠা">
                {paperPages.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">এই শব্দে কোনো প্রশ্ন মেলেনি।</p>}
                {paperPages.map((questionsOnPage, pageIndex) => <article key={`${selectedPaper.id}-${pageIndex}`} aria-label={`পৃষ্ঠা ${pageIndex + 1}`} className="paper-sheet mx-auto flex w-full max-w-3xl flex-col border border-border px-5 py-6 shadow-card sm:px-10 sm:py-9">
                  <header className="mb-5 flex items-center justify-between gap-3 border-b-2 border-primary pb-3">
                    <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wide text-primary">SSC Master AI</p><h3 className="truncate text-sm font-bold">{selectedPaper.title}</h3><p className="text-[10px] text-muted-foreground">{selectedBook.title} · {sourceLabel(selectedPaper)} · {selectedYear}</p></div>
                    <SchoolBookLogo title={selectedBook.title} studentClass={studentClass} className="h-12 w-9 shrink-0" />
                  </header>
                  <div className={`flex-1 space-y-5 leading-relaxed ${zoom === 0 ? "text-xs" : zoom === 1 ? "text-sm" : "text-base"}`}>
                    {questionsOnPage.map((question, index) => <section key={index} className="space-y-2 border-b border-border pb-4 last:border-b-0"><div className="font-semibold"><SafeMarkdown>{`${pageIndex * PAGE_SIZE + index + 1}. ${question.question}`}</SafeMarkdown></div>{question.answer && <div><span className="font-semibold">উত্তর:</span><SafeMarkdown>{question.answer}</SafeMarkdown></div>}{question.explanation && <div className="text-muted-foreground"><SafeMarkdown>{question.explanation}</SafeMarkdown></div>}</section>)}
                  </div>
                  <footer className="mt-6 flex justify-between border-t border-border pt-2 text-[10px] text-muted-foreground"><span>SSC Master AI · Test Paper</span><span className="tabular-nums">পৃষ্ঠা {pageIndex + 1} / {paperPages.length}</span></footer>
                </article>)}
              </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-3">
              <Button type="button" variant="outline" size="sm" disabled={matchingPapers.length === 0} onClick={() => { setSummaryOpen((open) => !open); setSummaryError(""); }}><Sparkles className="h-4 w-4" />AI Summarize</Button>
              <span className="text-[10px] text-muted-foreground">প্রকাশিত উৎসের বাইরে কোনো ঐতিহাসিক দাবি নয়</span>
            </div>

            {summaryOpen && <section className="space-y-3 border-b border-border pb-4" aria-label="Question paper summary">
              <h3 className="text-sm font-bold">বছর বেছে AI summary তৈরি করো</h3>
              <div className="flex flex-wrap items-end gap-2"><div className="min-w-32 flex-1 space-y-1.5"><label className="text-xs text-muted-foreground">বছর</label><Select value={summaryYear} onValueChange={setSummaryYear}><SelectTrigger aria-label="Summary-এর বছর"><SelectValue placeholder="বছর বেছে নাও" /></SelectTrigger><SelectContent>{availableYears.map((year) => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent></Select></div><Button type="button" disabled={summaryLoading || !summaryYear || summaryPapers.length === 0} onClick={() => void generateSummary()}>{summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Generate</Button></div>
              {summaryError && <p role="alert" className="text-xs text-destructive">{summaryError}</p>}
              {summary && <div className="space-y-3 border-y border-border py-4"><div><p className="text-sm font-extrabold">999+ IMPORTANT — AI ANALYZED</p><p className="mt-1 text-[10px] text-muted-foreground">এটি AI-র বিশ্লেষণ, পরীক্ষায় আসার নিশ্চয়তা নয়।</p></div><SafeMarkdown>{summary}</SafeMarkdown><AnswerActions content={summary} source="Test Paper AI বিশ্লেষণ" questionType="999+ Important" /><p className="text-[10px] text-muted-foreground">উৎস: {summaryPapers.map((row) => `${row.title} · ${sourceLabel(row)} · ${summaryYear}`).join("; ")}</p></div>}
            </section>}

            </section>}
          </>}
        </section>}
      </>}
    </main>
  </AppLayout>;
}