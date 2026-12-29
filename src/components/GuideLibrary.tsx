import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Bookmark, BookmarkCheck, ChevronRight, Download, Eye, LibraryBig, Loader2, MessageSquare, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";
import StudyPathBar from "@/components/StudyPathBar";
import PdfDocumentLibrary from "@/components/PdfDocumentLibrary";
import { BrandedPdfPage, buildBrandedPdf } from "@/components/pdf/BrandedPdfPage";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { SchoolBook } from "@/hooks/useSchoolLibrary";
import { GUIDE_COMPANIES, getGuideCompany, guideChatPath } from "@/lib/guideCatalog";
import { downloadBlob } from "@/lib/certificateRender";
import type { EducationType, StudentClass } from "@/lib/studentClass";

type GuideLibraryProps = {
  studentClass: StudentClass;
  educationType: EducationType;
  books: SchoolBook[];
  loading: boolean;
  error: string;
};

export default function GuideLibrary({ studentClass, educationType, books, loading, error }: GuideLibraryProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const company = getGuideCompany(params.get("company"));
  const selectedBook = books.find((book) => book.id === params.get("subject")) ?? null;
  const educationLabel = educationType === "madrasa" ? "Madrasa" : "School";
  const pdfRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const savedKey = `ssc_saved_guides_${studentClass}`;
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!company) { setSaved(false); return; }
    try { setSaved((JSON.parse(localStorage.getItem(savedKey) ?? "[]") as string[]).includes(company.id)); }
    catch { setSaved(false); }
  }, [company?.id, savedKey]);
  const toggleSaved = () => {
    if (!company) return;
    try {
      const stored = JSON.parse(localStorage.getItem(savedKey) ?? "[]") as string[];
      const next = saved ? stored.filter((id) => id !== company.id) : [...new Set([...stored, company.id])];
      localStorage.setItem(savedKey, JSON.stringify(next));
      setSaved(!saved);
      toast.success(saved ? "গাইডটি Saved তালিকা থেকে সরানো হয়েছে" : "গাইডটি Saved তালিকায় রাখা হয়েছে");
    } catch { toast.error("গাইডটি Save করা যায়নি"); }
  };
  const sectionsQuery = useQuery({
    queryKey: ["guide-book-contents", selectedBook?.id ?? ""],
    enabled: Boolean(selectedBook?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("school_book_sections").select("id,title,section_type,sort_order").eq("book_id", selectedBook!.id).eq("published", true).eq("verified", true).order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const chapters = (sectionsQuery.data ?? []).filter((item) => item.section_type === "chapter");
  const topics = (sectionsQuery.data ?? []).filter((item) => item.section_type === "topic");
  const subjectPages = useMemo(() => {
    const pages: SchoolBook[][] = [];
    for (let index = 0; index < books.length; index += 12) pages.push(books.slice(index, index + 12));
    return pages;
  }, [books]);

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

  const runPdfAction = async (kind: "download" | "share") => {
    if (!company) return;
    setBusy(kind);
    try {
      const blob = await buildBrandedPdf(pdfRef.current);
      const fileName = `SSC-Master-AI-${company.id}-Class-${studentClass}-${educationType}-Guide.pdf`;
      const file = new File([blob], fileName, { type: "application/pdf" });
      if (kind === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${company.name} · SSC Master AI` });
      } else {
        downloadBlob(blob, fileName);
        toast.success(kind === "share" ? "এই ডিভাইসে PDF Share নেই, তাই ডাউনলোড হয়েছে" : "SSC Master AI PDF ডাউনলোড হয়েছে");
      }
    } catch (actionError) {
      if ((actionError as Error).name !== "AbortError") toast.error("PDF তৈরি করা যায়নি। আবার চেষ্টা করো।");
    } finally {
      setBusy(null);
    }
  };

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 border-b border-border px-4 py-5 sm:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={goBack} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-primary-foreground/70">Class {studentClass} · {educationLabel}</p>
        <h1 className="text-lg font-bold text-primary-foreground">{company ? `${company.name} গাইড` : "গাইড / Made Easy"}</h1>
      </div>
      <div className="ml-auto flex items-center gap-2"><Button type="button" size="sm" variant="secondary" onClick={() => navigate("/test-paper?view=paper")}>Test Paper</Button><LibraryBig className="h-5 w-5 text-primary-foreground" /></div>
    </header>

    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 pb-28 sm:px-6">
      {!user ? <section className="space-y-3 border-y border-border py-5">
        <p className="text-sm font-semibold">গাইড দেখতে Sign in করো।</p>
        <Button type="button" onClick={() => navigate("/auth")}>Sign in</Button>
      </section> : loading ? <p role="status" className="border-y border-border py-4 text-sm text-muted-foreground">গাইডের বিষয় লোড হচ্ছে…</p> : error ? <p role="alert" className="border-y border-border py-4 text-sm text-destructive">{error}</p> : <>
        {!company ? <section className="space-y-3" aria-labelledby="guide-company-heading">
          <div className="border-b border-border pb-3">
            <h2 id="guide-company-heading" className="text-sm font-bold">গাইডের প্রকাশক বেছে নাও</h2>
          </div>
          <div className="flex flex-col gap-2">
            {GUIDE_COMPANIES.map((item) => <Button key={item.id} type="button" variant="ghost" aria-label={`${item.name} গাইড`} onClick={() => chooseCompany(item.id)} className="h-auto min-h-20 w-full justify-start gap-4 whitespace-normal rounded-xl border border-border bg-card px-4 py-3 text-left shadow-card">
              <img src={item.logo} alt={`${item.name} logo`} className="h-14 w-14 shrink-0 rounded-2xl object-contain" />
              <span className="min-w-0 flex-1 text-base font-bold text-foreground">{item.name}</span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Button>)}
          </div>
        </section> : !selectedBook ? <section className="space-y-5" aria-labelledby="guide-subject-heading">
          <StudyPathBar steps={[{ label: "গাইডের কোম্পানি", onClick: showCompanies }, { label: company.name }]} />
          <div className="sticky top-0 z-20 -mx-4 grid grid-cols-2 gap-2 border-y border-border bg-background/95 px-4 py-2 backdrop-blur sm:mx-0 sm:grid-cols-4 sm:rounded-xl sm:border">
            <Button type="button" size="sm" variant="outline" onClick={() => pdfRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}><Eye className="h-4 w-4" />Preview</Button>
            <Button type="button" size="sm" variant={saved ? "secondary" : "outline"} onClick={toggleSaved}>{saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{saved ? "Saved" : "Save"}</Button>
            <Button type="button" size="sm" disabled={!!busy} onClick={() => void runPdfAction("download")}>{busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download</Button>
            <Button type="button" size="sm" variant="secondary" disabled={!!busy} onClick={() => void runPdfAction("share")}>{busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}Share</Button>
          </div>
          <div ref={pdfRef} className="scroll-mt-20 space-y-5" aria-label="SSC Master AI branded guide preview">
            <BrandedPdfPage number={1}>
              <div style={{ textAlign: "center", paddingTop: 42 }}>
                <img src={company.logo} alt={company.name} style={{ width: 150, height: 150, objectFit: "contain", margin: "0 auto", borderRadius: 28 }} />
                <p style={{ fontSize: 18, color: "#1d4ed8", marginTop: 26, fontWeight: 700 }}>SSC MASTER AI · ORIGINAL STUDY GUIDE</p>
                <h2 style={{ fontSize: 42, fontWeight: 800, marginTop: 24, lineHeight: 1.25 }}>{company.name}</h2>
                <p style={{ fontSize: 25, marginTop: 16 }}>Class {studentClass} · {educationLabel}</p>
                <div style={{ margin: "44px auto 0", maxWidth: 520, border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 18, padding: "22px", fontSize: 17, lineHeight: 1.8, color: "#334155", textAlign: "left" }}>
                  <div><b>শিক্ষাধারা:</b> {educationLabel}</div>
                  <div><b>শ্রেণি:</b> Class {studentClass}</div>
                  <div><b>বিষয়:</b> {books.length}টি নির্বাচিত বই</div>
                  <div><b>প্রস্তুতকারক:</b> SSC Master AI</div>
                </div>
                <p style={{ fontSize: 14, color: "#475569", marginTop: 34, lineHeight: 1.7 }}>এটি SSC Master AI-এর নিজস্ব study companion ও বিষয়সূচি। প্রকাশকের মূল বই বা গাইডের কপি নয়।</p>
              </div>
            </BrandedPdfPage>
            {subjectPages.map((page, pageIndex) => <BrandedPdfPage key={pageIndex} number={pageIndex + 2}>
              <h2 style={{ fontSize: 27, fontWeight: 800, borderBottom: "3px solid #1d4ed8", paddingBottom: 12 }}>{company.name} · বিষয়সূচি</h2>
              <p style={{ fontSize: 14, color: "#475569", marginTop: 8 }}>Class {studentClass} · {educationLabel}</p>
              <div style={{ marginTop: 18 }}>{page.map((book, index) => <div key={book.id} style={{ display: "flex", gap: 12, alignItems: "baseline", borderBottom: "1px dashed #cbd5e1", padding: "10px 0", fontSize: 18, lineHeight: 1.5 }}>
                <b style={{ minWidth: 32, color: "#1d4ed8" }}>{pageIndex * 12 + index + 1}.</b><span style={{ flex: 1 }}>{book.title}</span><span style={{ fontSize: 12, color: "#64748b" }}>{book.edition || ""}</span>
              </div>)}</div>
            </BrandedPdfPage>)}
          </div>
          <div className="border-b border-border pb-3">
            <h2 id="guide-subject-heading" className="text-sm font-bold">{company.name} · বিষয় বেছে নাও</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">Class {studentClass} · {educationLabel}</p>
          </div>
          {books.length === 0 ? <p className="border-y border-border py-5 text-sm text-muted-foreground">এই Class ও {educationLabel}-এর জন্য এখনো বিষয়ের তালিকা নেই।</p> : <div className="flex flex-col gap-2">
            {books.map((book) => <Button key={book.id} type="button" variant="ghost" aria-label={`${company.name} ${book.title} গাইড`} onClick={() => chooseSubject(book.id)} className="h-auto min-h-16 w-full justify-start gap-3 whitespace-normal rounded-xl border border-border bg-card px-4 py-3 text-left shadow-card">
              <BookOpen className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold leading-relaxed text-foreground">{book.title}</span><span className="mt-1 block text-[10px] font-normal text-muted-foreground">Class {studentClass} · {company.name}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>)}
          </div>}
        </section> : <section className="space-y-5" aria-labelledby="selected-guide-heading">
          <StudyPathBar steps={[{ label: "গাইডের কোম্পানি", onClick: showCompanies }, { label: company.name, onClick: showSubjects }, { label: selectedBook.title }]} />
          <div className="rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-4">
              <img src={company.logo} alt={company.name} className="h-14 w-14 shrink-0 rounded-xl object-contain" />
              <div className="min-w-0"><p className="text-xs font-semibold text-primary">{company.name} · Class {studentClass}</p><h2 id="selected-guide-heading" className="mt-1 text-xl font-bold leading-relaxed">{selectedBook.title} গাইড</h2><p className="mt-2 text-sm text-muted-foreground">{educationLabel} · SSC Master AI original study companion</p></div>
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
