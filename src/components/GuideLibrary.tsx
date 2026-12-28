import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookOpen, ChevronRight, LibraryBig, MessageSquare, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import StudyPathBar from "@/components/StudyPathBar";
import PdfDocumentLibrary from "@/components/PdfDocumentLibrary";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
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
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              <Button type="button" onClick={() => navigate(guideChatPath(company.name, selectedBook.title))}><MessageSquare className="h-4 w-4" />AI পাঠ-সহায়তা</Button>
              <Button type="button" variant="outline" onClick={showSubjects}>অন্য বিষয়</Button>
            </div>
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
