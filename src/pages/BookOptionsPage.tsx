import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ExternalLink, FileText, MessageSquare } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import SafeMarkdown from "@/components/SafeMarkdown";
import { useSchoolLibrary, type SchoolSection } from "@/hooks/useSchoolLibrary";
import { supabase } from "@/integrations/supabase/client";
import SchoolBookLogo from "@/components/SchoolBookLogo";
import type { AppContentRow } from "@/lib/adminContent";
import { canAccessBoardQuestions } from '@/lib/schoolAccess';
import { officialBookSource } from "@/lib/officialBookSources";

export default function BookOptionsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { studentClass, books, loading, error: libraryError } = useSchoolLibrary();
  const book = books.find((item) => item.id === params.get("bookId") || item.title === params.get("book"));
  const officialSource = book ? officialBookSource(book) : null;
  const readUrl = officialSource?.readUrl ?? book?.read_url;
  const [sections, setSections] = useState<SchoolSection[]>([]);
  const [questions, setQuestions] = useState<AppContentRow[]>([]);
  const [selected, setSelected] = useState<SchoolSection | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setSections([]); setQuestions([]); setSelected(null); setError("");
    if (!book) return;
    setPending(true);
    void Promise.all([
      supabase.from("school_book_sections").select("*").eq("book_id", book.id).eq("published", true).eq("verified", true).order("sort_order"),
      supabase.rpc("get_my_school_content", { _kind: "question_bank", _book_id: book.id }),
    ]).then(([sectionResult, questionResult]) => {
      if (!active) return;
      if (sectionResult.error || questionResult.error) { setError("অধ্যায় বা প্রশ্ন আনা যায়নি।"); return; }
      setSections(sectionResult.data ?? []);
      const records = (questionResult.data ?? []) as unknown as AppContentRow[];
      setQuestions(canAccessBoardQuestions(studentClass) ? records : records.filter((record) => record.payload.source !== 'board' && !record.payload.board && record.payload.questionSource !== 'board'));
    }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [book?.id, studentClass]);
  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 px-5 py-6"><Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft /></Button><h1 className="text-lg font-bold text-primary-foreground">{book?.title ?? "পাঠ্যবই"}</h1></header>
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      {loading ? <p role="status">বই লোড হচ্ছে…</p> : !book ? <div className="space-y-3"><p className="text-muted-foreground">{libraryError || "এই বইটি তোমার নির্বাচিত ক্লাসের তালিকায় নেই।"}</p><Button onClick={() => navigate("/all-books")}>নিজের ক্লাসের বই দেখো</Button></div> : <>
        <section className="flex items-center gap-5 border-b border-border pb-6"><SchoolBookLogo title={book.title} studentClass={studentClass} className="h-40 w-28 shrink-0" /><div className="min-w-0 space-y-3"><h2 className="text-xl font-bold text-foreground">{book.title}</h2><p className="text-sm text-muted-foreground">Class {studentClass} · NCTB ২০২৬ · বাংলা মাধ্যম</p><div className="flex flex-wrap gap-2">
          {readUrl && <Button asChild><a href={readUrl} target="_blank" rel="noopener noreferrer"><BookOpen className="h-4 w-4" />বই পড়ো</a></Button>}
          {officialSource?.backupUrl && <Button asChild variant="outline"><a href={officialSource.backupUrl} target="_blank" rel="noopener noreferrer">বিকল্প সরকারি লিংক<ExternalLink className="h-4 w-4" /></a></Button>}
          <Button asChild variant="outline"><a href={book.source_url} target="_blank" rel="noopener noreferrer">অফিসিয়াল উৎস<ExternalLink className="h-4 w-4" /></a></Button>
          {sections.some((section) => section.section_type === "chapter") && <Button variant="outline" onClick={() => navigate(`/book-pdf?bookId=${encodeURIComponent(book.id)}`)}><FileText className="h-4 w-4" />SSC Master AI PDF</Button>}
        </div>{officialSource && <p className="text-xs leading-relaxed text-muted-foreground">এনসিটিবির ২০২৬ তালিকার সঙ্গে লিংক মিলেছে · ১৭ ডিসেম্বর ২০২৬। প্রথম লিংক ব্যস্ত থাকলে বিকল্প সরকারি লিংক চেষ্টা করো।</p>}</div></section>
        {pending && <p role="status">অধ্যায় ও প্রশ্ন লোড হচ্ছে…</p>}{error && <p role="alert" className="text-destructive">{error}</p>}
        <section className="space-y-3"><h2 className="text-base font-bold">অধ্যায়</h2>{!pending && !error && sections.length === 0 && <p className="text-sm text-muted-foreground">যাচাইকৃত অধ্যায়ের তালিকা এখনো যুক্ত হয়নি। আসল বইটি অফিসিয়াল উৎসে পড়তে পারো।</p>}
          <div className="divide-y divide-border">{sections.filter((section) => section.section_type === "chapter").map((section) => <Button key={section.id} variant="ghost" className="h-auto w-full justify-start whitespace-normal py-3 text-left" onClick={() => setSelected(section)}>{section.title}</Button>)}</div>
          {selected && <div className="space-y-3 border-t border-border pt-4"><h3 className="font-bold">{selected.title}</h3><p className="text-xs text-muted-foreground">সরকারি বইয়ের সঙ্গে যাচাইকৃত{selected.page_start ? ` · বইয়ের পৃষ্ঠা ${selected.page_start}` : ""}</p><Button asChild size="sm" variant="outline"><a href={selected.source_url} target="_blank" rel="noopener noreferrer">অধ্যায়ের সরকারি উৎস<ExternalLink className="h-4 w-4" /></a></Button>{sections.filter((section) => section.parent_id === selected.id).map((section) => <details key={section.id}><summary className="cursor-pointer py-2 font-semibold">{section.title}</summary><SafeMarkdown>{section.lesson_text ?? ""}</SafeMarkdown></details>)}<SafeMarkdown>{selected.lesson_text ?? ""}</SafeMarkdown>{!selected.lesson_text && <p className="text-sm text-muted-foreground">এখানে যাচাইকৃত সূচিপত্র দেওয়া হয়েছে, বইয়ের পূর্ণ পাঠ কপি করা হয়নি। বই পড়ো থেকে অধ্যায়টি পড়তে পারো।</p>}</div>}
        </section>
        <section className="space-y-3 border-t border-border pt-5"><h2 className="font-bold">প্রকাশিত প্রশ্ন</h2>{!pending && !error && questions.length === 0 && <p className="text-sm text-muted-foreground">এই বইয়ের যাচাইকৃত প্রশ্ন এখনো প্রকাশিত হয়নি।</p>}{questions.map((record) => <article key={record.id} className="space-y-3 border-b border-border py-3"><h3 className="font-semibold">{record.title}</h3>{record.payload.questions?.map((question, index) => <details key={index}><summary className="cursor-pointer text-sm"><SafeMarkdown>{question.q}</SafeMarkdown></summary>{question.options?.map((option) => <SafeMarkdown key={option} className="text-sm text-muted-foreground">{option}</SafeMarkdown>)}<SafeMarkdown className="mt-2 text-sm">{question.answer ?? ""}</SafeMarkdown><SafeMarkdown>{question.explanation ?? ""}</SafeMarkdown></details>)}</article>)}</section>
        <Button variant="outline" onClick={() => navigate(`/chat?subject=${encodeURIComponent(book.title)}${selected ? `&chapter=${encodeURIComponent(selected.title)}` : ""}&mode=ai-explain`)}><MessageSquare className="h-4 w-4" />AI-এর সাহায্য নাও</Button>
      </>}
    </main>
  </AppLayout>;
}
