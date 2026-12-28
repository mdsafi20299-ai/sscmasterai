import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, ChevronRight, LibraryBig, MessageSquare, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import StudyPathBar from "@/components/StudyPathBar";
import PdfDocumentLibrary from "@/components/PdfDocumentLibrary";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { SchoolBook } from "@/hooks/useSchoolLibrary";
import { GUIDE_COMPANIES, getGuideCompany, guideChatPath } from "@/lib/guideCatalog";
import type { EducationType, StudentClass } from "@/lib/studentClass";

type GuideLibraryProps = {
  studentClass: StudentClass;
  educationType: EducationType;
  books: SchoolBook[];
  loading: boolean;
  error: string;
};

/** Class 1–9 guide picker: company → subject → independent AI study help. */
export default function GuideLibrary({ studentClass, educationType, books, loading, error }: GuideLibraryProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const company = getGuideCompany(params.get("company"));
  const selectedBook = books.find((book) => book.id === params.get("subject")) ?? null;
  const educationLabel = educationType === "madrasa" ? "Madrasa" : "School";
  const sectionsQuery = useQuery({ queryKey: ["guide-book-contents", selectedBook?.id ?? ""], enabled: Boolean(selectedBook?.id), queryFn: async () => { const { data, error } = await supabase.from("school_book_sections").select("id,title,section_type,sort_order").eq("book_id", selectedBook!.id).eq("published", true).eq("verified", true).order("sort_order"); if (error) throw error; return data ?? []; } });
  const chapters = (sectionsQuery.data ?? []).filter((item) => item.section_type === "chapter");
  const topics = (sectionsQuery.data ?? []).filter((item) => item.section_type === "topic");

  const chooseCompany = (id: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set("company", id);
    next.delete("subject");
    next.delete("book");
    return next;
  });
  const chooseSubject = (id: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    next.set("subject", id);
    return next;
  });
  const showCompanies = () => setParams((previous) => {
    const next = new URLSearchParams(previous);
    next.delete("company");
    next.delete("subject");
    return next;
  });
  const showSubjects = () => setParams((previous) => {
    const next = new URLSearchParams(previous);
    next.delete("subject");
    return next;
  });
  const goBack = () => {
    if (selectedBook) showSubjects();
    else if (company) showCompanies();
    else navigate(-1);
  };

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={goBack} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-primary-foreground/70">Class {studentClass} · {educationLabel}</p>
        <h1 className="text-lg font-bold text-primary-foreground">{company ? `${company.name} গাইড` : "গাইড / Made Easy"}</h1>
      </div>
      <div className="ml-auto flex items-center gap-2">{studentClass === 10 && <Button type="button" size="sm" variant="secondary" onClick={() => navigate("/test-paper")}>Test Paper</Button>}<LibraryBig className="h-5 w-5 text-primary-foreground" /></div>
    </header>

    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-28 sm:px-6">
      {!user ? <section className="space-y-3 border-y border-border py-5">
        <p className="text-sm font-semibold">গাইড দেখতে Sign in করো।</p>
        <Button type="button" onClick={() => navigate("/auth")}>Sign in</Button>
      </section> : loading ? <p role="status" className="border-y border-border py-4 text-sm text-muted-foreground">গাইডের বিষয় লোড হচ্ছে…</p> : error ? <p role="alert" className="border-y border-border py-4 text-sm text-destructive">{error}</p> : <>
        {!company ? <section className="space-y-4" aria-labelledby="guide-company-heading">
          <div className="border-b border-border pb-3">
            <h2 id="guide-company-heading" className="text-sm font-bold">গাইডের কোম্পানি বেছে নাও</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">Class {studentClass}-এর জন্য যে কোম্পানির গাইড চাই, সেটাতে চাপ দাও।</p>
          </div>
          <div className="flex flex-col gap-2">
            {GUIDE_COMPANIES.map((item) => <Button key={item.id} type="button" variant="ghost" aria-label={`${item.name} গাইড`} onClick={() => chooseCompany(item.id)} className="h-auto min-h-24 w-full justify-start gap-3 whitespace-normal rounded-xl border border-border bg-card p-4 text-left shadow-card">
              <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-primary/25 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white shadow-lg"><span className="text-lg font-black tracking-tight text-cyan-200">{item.mark}</span><span className="text-[7px] font-bold tracking-[0.16em] text-white/65">GUIDE</span></span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-foreground">{item.name}</span>
                <span className="mt-1 block text-xs font-normal text-muted-foreground">এই কোম্পানির গাইডের বিষয় দেখো</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Button>)}
          </div>
          <p className="border-l-2 border-primary pl-3 text-xs leading-relaxed text-muted-foreground">কোম্পানি বেছে নিলে তোমার Class {studentClass} ও {educationLabel}-এর বিষয়গুলো দেখাবে।</p>
        </section> : !selectedBook ? <section className="space-y-4" aria-labelledby="guide-subject-heading">
          <StudyPathBar steps={[{ label: "গাইডের কোম্পানি", onClick: showCompanies }, { label: company.name }]} />
          <div className="border-b border-border pb-3">
            <h2 id="guide-subject-heading" className="text-sm font-bold">{company.name} · বিষয় বেছে নাও</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">এই কোম্পানির গাইডের জন্য Class {studentClass}-এর একটি বিষয় নির্বাচন করো।</p>
          </div>
          {books.length === 0 ? <p className="border-y border-border py-5 text-sm text-muted-foreground">এই Class ও {educationLabel}-এর জন্য এখনো বিষয়ের তালিকা নেই।</p> : <div className="flex flex-col gap-2">
            {books.map((book) => <Button key={book.id} type="button" variant="ghost" aria-label={`${company.name} ${book.title} গাইড`} onClick={() => chooseSubject(book.id)} className="h-auto min-h-16 w-full justify-start gap-3 whitespace-normal rounded-xl border border-border bg-card px-4 py-3 text-left shadow-card">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><BookOpen className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold leading-relaxed text-foreground">{book.title}</span><span className="mt-1 block text-[10px] font-normal text-muted-foreground">Class {studentClass} · {company.name}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>)}
          </div>}
        </section> : <section className="space-y-5" aria-labelledby="selected-guide-heading">
          <StudyPathBar steps={[{ label: "গাইডের কোম্পানি", onClick: showCompanies }, { label: company.name, onClick: showSubjects }, { label: selectedBook.title }]} />
          <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="h-7 w-7" /></span>
              <div className="min-w-0"><p className="text-xs font-semibold text-primary">{company.name} · Class {studentClass}</p><h2 id="selected-guide-heading" className="mt-1 text-xl font-bold leading-relaxed">{selectedBook.title} গাইড</h2><p className="mt-2 text-sm text-muted-foreground">{educationLabel} · {company.name} গাইডের জন্য বিষয় নির্বাচন সম্পূর্ণ</p></div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
              <div><dt className="text-muted-foreground">শ্রেণি</dt><dd className="mt-1 font-semibold">Class {studentClass}</dd></div>
              <div><dt className="text-muted-foreground">শিক্ষাধারা</dt><dd className="mt-1 font-semibold">{educationLabel}</dd></div>
              <div><dt className="text-muted-foreground">সংস্করণ</dt><dd className="mt-1 font-semibold">{selectedBook.edition || "তথ্য দেওয়া হয়নি"}</dd></div>
              <div><dt className="text-muted-foreground">মাধ্যম</dt><dd className="mt-1 font-semibold">{selectedBook.medium || "তথ্য দেওয়া হয়নি"}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              <Button type="button" onClick={() => navigate(guideChatPath(company.name, selectedBook.title))}><MessageSquare className="h-4 w-4" />AI পাঠ-সহায়তা</Button>
              {selectedBook.read_url && <Button type="button" variant="outline" onClick={() => window.open(selectedBook.read_url!, "_blank", "noopener,noreferrer")}>বই পড়ো</Button>}
              <Button type="button" variant="outline" onClick={showSubjects}>অন্য বিষয়</Button>
            </div>
          </div>
          <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="guide-contents-heading">
            <h3 id="guide-contents-heading" className="text-sm font-bold">বইয়ের সূচিপত্র</h3>
            {sectionsQuery.isLoading ? <p role="status" className="mt-3 text-xs text-muted-foreground">সূচিপত্র লোড হচ্ছে…</p> : sectionsQuery.isError ? <p role="alert" className="mt-3 text-xs text-destructive">সূচিপত্র আনা যায়নি। পরে আবার চেষ্টা করো।</p> : chapters.length === 0 ? <p className="mt-3 text-xs text-muted-foreground">যাচাইকৃত অধ্যায় এখনো প্রকাশিত হয়নি।</p> : <ol className="mt-3 space-y-2">{chapters.map((chapter, index) => <li key={chapter.id} className="rounded-lg border border-border px-3 py-2"><span className="mr-2 font-bold text-primary">{index + 1}.</span><span className="text-xs font-semibold">{chapter.title}</span></li>)}</ol>}
            {topics.length > 0 && <p className="mt-3 text-[11px] text-muted-foreground">যাচাইকৃত Topic: {topics.length}টি</p>}
          </section>
          </div>
          <PdfDocumentLibrary kind="guide_paper" studentClass={studentClass} educationType={educationType} subject={selectedBook.title} provider={company.name} />
          <div className="space-y-2 border-l-2 border-primary pl-4 text-sm leading-relaxed text-muted-foreground">
            <p className="flex items-center gap-2 font-semibold text-foreground"><Sparkles className="h-4 w-4 text-primary" />স্বাধীন AI পাঠ-সহায়তা</p>
            <p>এখানে প্রকাশকের মূল গাইডের লেখা বা PDF কপি করা হয়নি। নির্বাচিত কোম্পানি ও বিষয়ের জন্য AI তোমাকে ধারণা, সূত্র ও অনুশীলনী বুঝতে সাহায্য করবে।</p>
          </div>
        </section>}
      </>}
    </main>
  </AppLayout>;
}
