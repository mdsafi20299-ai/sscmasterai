import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, ExternalLink, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { BrandedPdfPage, buildBrandedPdf } from "@/components/pdf/BrandedPdfPage";
import appLogo from "@/assets/ssc-master-ai-logo.svg";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { supabase } from "@/integrations/supabase/client";
import { useChapterNotes } from "@/hooks/useChapterNotes";
import { bookOutlineRows, bookPdfFileName, paginateOutline, parseNoteBlocks } from "@/lib/bookPdf";
import { downloadBlob } from "@/lib/certificateRender";
import { officialBookSource } from "@/lib/officialBookSources";

const bn = (value: number | string) => String(value).replace(/\d/gu, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

export default function BookPdfPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { studentClass, educationType, books, loading } = useSchoolLibrary();
  const book = books.find((item) => item.id === params.get("bookId"));
  const pagesRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const sections = useQuery({
    queryKey: ["book-pdf-sections", book?.id ?? ""],
    enabled: Boolean(book?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("school_book_sections").select("id,parent_id,title,section_type,sort_order,page_start")
        .eq("book_id", book!.id).eq("published", true).eq("verified", true).order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = bookOutlineRows(sections.data ?? []);
  const pages = paginateOutline(rows);
  const chapterCount = rows.filter((row) => row.kind === "chapter").length;
  const topicCount = rows.length - chapterCount;
  const source = book ? officialBookSource(book) : null;
  const chapters = [...(sections.data ?? [])].filter((section) => section.section_type === "chapter").sort((x, y) => x.sort_order - y.sort_order);
  const chapterNotes = useChapterNotes(chapters.map((chapter) => chapter.id));
  const noteChapters = chapters.map((chapter, index) => ({ chapter, number: index + 1, note: chapterNotes.notes[chapter.id]?.note })).filter((item) => item.note);
  const system = educationType === "madrasa" ? "Madrasa" : "School";

  const run = async (kind: "download" | "share") => {
    if (!book) return;
    setBusy(kind);
    try {
      const blob = await buildBrandedPdf(pagesRef.current);
      const file = new File([blob], bookPdfFileName(book.title, studentClass), { type: "application/pdf" });
      if (kind === "share" && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${book.title} · SSC Master AI` });
      else { downloadBlob(blob, file.name); toast.success(kind === "share" ? "এই ডিভাইসে Share নেই, তাই PDF ডাউনলোড হয়েছে" : "PDF ডাউনলোড শুরু হয়েছে"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("PDF তৈরি করা যায়নি");
    } finally { setBusy(null); }
  };

  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 px-5 py-6"><Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft /></Button><div className="min-w-0"><p className="text-[10px] font-semibold text-primary-foreground/70">SSC Master AI PDF</p><h1 className="truncate text-lg font-bold text-primary-foreground">{book?.title ?? "পাঠ্যবই"}</h1></div></header>
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-5 pb-28">
      {book && <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">আসল বই ও SSC Master AI নোট আলাদা</h2>
        <p className="text-sm text-muted-foreground">মূল বই সরকারি সাইট থেকে পড়ো। নিচের সূচি ও AI নোট মূল বইয়ের PDF নয়।</p>
        <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><a href={book.read_url || source?.readUrl || book.source_url} target="_blank" rel="noopener noreferrer">আসল সরকারি বই / PDF<ExternalLink className="h-4 w-4" /></a></Button>
          {source?.backupUrl && <Button asChild variant="outline"><a href={source.backupUrl} target="_blank" rel="noopener noreferrer">বিকল্প সরকারি PDF</a></Button>}</div>
      </div>}
      {loading || sections.isLoading ? <p role="status">PDF পাতা তৈরি হচ্ছে…</p>
        : !book ? <div className="space-y-3"><p className="text-muted-foreground">এই বইটি তোমার নির্বাচিত ক্লাসের তালিকায় নেই।</p><Button onClick={() => navigate("/all-books")}>নিজের ক্লাসের বই দেখো</Button></div>
        : sections.isError ? <p role="alert" className="text-destructive">অধ্যায়ের তালিকা আনা যায়নি।</p>
        : rows.length === 0 ? <div className="space-y-3"><p className="text-sm leading-relaxed text-muted-foreground">এই বইয়ের অধ্যায় এখনো সরকারি বইয়ের সঙ্গে মিলিয়ে যাচাই করা হয়নি, তাই PDF পাতা তৈরি করা হয়নি। অনুমান করে কোনো অধ্যায় লেখা হয় না।</p><Button variant="outline" onClick={() => navigate(`/book-options?bookId=${encodeURIComponent(book.id)}`)}>বইয়ের পাতায় ফিরে যাও</Button></div>
        : <>
          <div className="sticky top-0 z-10 -mx-4 grid grid-cols-2 gap-2 bg-background/90 px-4 py-2 backdrop-blur">
            <Button onClick={() => void run("download")} disabled={!!busy || chapterNotes.loading}>{busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}PDF ডাউনলোড</Button>
            <Button variant="secondary" onClick={() => void run("share")} disabled={!!busy || chapterNotes.loading}>{busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}শেয়ার</Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">মোট {bn(pages.length + 1 + noteChapters.length)} পৃষ্ঠা · {bn(chapterCount)}টি অধ্যায়{topicCount ? ` · ${bn(topicCount)}টি টপিক` : ""} · {bn(noteChapters.length)}টি AI নোট। এটি SSC Master AI-এর নিজের সাজানো পাতা; বইয়ের পূর্ণ পাঠ এখানে কপি করা হয়নি।</p>
          {chapterNotes.loading ? <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />AI নোট তৈরি হচ্ছে… {bn(chapterNotes.ready)}/{bn(chapters.length)}</p>
            : chapterNotes.failed > 0 && <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-destructive"><span>{bn(chapterNotes.failed)}টি অধ্যায়ের AI নোট এখন তৈরি করা যায়নি; সেগুলো PDF-এ নেই।</span><Button type="button" size="sm" variant="outline" onClick={chapterNotes.retry}>আবার চেষ্টা করো</Button></div>}
          <div ref={pagesRef} className="space-y-6" aria-label="PDF পৃষ্ঠাসমূহ">
            <BrandedPdfPage number={1}><div style={{ textAlign: "center", paddingTop: 70 }}>
              <img src={appLogo} alt="SSC Master AI" style={{ width: 120, height: 120, borderRadius: 28, margin: "0 auto", boxShadow: "0 12px 30px rgba(11,42,107,.25)" }} />
              <p style={{ fontSize: 20, color: "#1d4ed8", marginTop: 34, fontWeight: 700 }}>Class {studentClass} · {system} · NCTB {book.edition}</p>
              <h2 style={{ fontSize: 50, fontWeight: 800, marginTop: 12, lineHeight: 1.3 }}>{book.title}</h2>
              <p style={{ fontSize: 24, color: "#334155", marginTop: 14 }}>যাচাইকৃত অধ্যায়সূচি</p>
              <div style={{ margin: "44px auto 0", maxWidth: 520, border: "1px solid #bfdbfe", background: "#eff6ff", borderRadius: 18, padding: "18px 22px", fontSize: 17, lineHeight: 1.7, color: "#334155", textAlign: "left" }}>
                <div><b>অধ্যায়:</b> {bn(chapterCount)}টি{topicCount ? ` · টপিক: ${bn(topicCount)}টি` : ""}</div>
                <div><b>উৎস:</b> জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB), {bn(book.edition)} শিক্ষাবর্ষের বই</div>
                {source && <div><b>মিলিয়ে দেখা হয়েছে:</b> {bn(source.checkedAt)}</div>}
              </div>
              <p style={{ fontSize: 15, color: "#475569", marginTop: 30, lineHeight: 1.7 }}>অধ্যায়ের নাম ও পৃষ্ঠা নম্বর সরকারি বইয়ের সূচিপত্র থেকে মিলিয়ে নেওয়া।<br />বইয়ের পূর্ণ পাঠ ও ছবি এই PDF-এ নেই; পুরো বই পড়তে NCTB-এর সাইট ব্যবহার করো।</p>
            </div></BrandedPdfPage>
            {pages.map((page, index) => <BrandedPdfPage key={index} number={index + 2}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, borderBottom: "3px solid #1d4ed8", paddingBottom: 10 }}><h2 style={{ fontSize: 28, fontWeight: 800 }}>{book.title} · সূচিপত্র</h2><span style={{ fontSize: 15, color: "#475569", whiteSpace: "nowrap" }}>বইয়ের পৃষ্ঠা</span></div>
              <div style={{ marginTop: 10 }}>{page.map((row) => <div key={row.number} style={{ display: "flex", alignItems: "baseline", gap: 12, borderBottom: "1px dashed #cbd5e1", padding: row.kind === "chapter" ? "9px 0" : "5px 0 5px 34px", fontSize: row.kind === "chapter" ? 19 : 15.5, fontWeight: row.kind === "chapter" ? 700 : 400, color: row.kind === "chapter" ? "#0b2a6b" : "#334155", lineHeight: 1.45 }}>
                <span style={{ minWidth: row.kind === "chapter" ? 34 : 40, color: "#1d4ed8", fontWeight: 700 }}>{bn(row.number)}</span>
                <span style={{ flex: 1 }}>{row.title}</span>
                <span style={{ fontWeight: 700, color: "#1d4ed8" }}>{row.page === null ? "—" : bn(row.page)}</span>
              </div>)}</div>
            </BrandedPdfPage>)}
            {noteChapters.map((item, index) => <BrandedPdfPage key={item.chapter.id} number={pages.length + 2 + index}>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#1d4ed8" }}>অধ্যায় {bn(item.number)} · AI নোট</p>
              <h2 style={{ fontSize: 27, fontWeight: 800, borderBottom: "3px solid #1d4ed8", paddingBottom: 8, lineHeight: 1.35 }}>{item.chapter.title}</h2>
              <p style={{ marginTop: 8, fontSize: 12.5, color: "#92400e", background: "#fef3c7", borderRadius: 10, padding: "6px 10px", lineHeight: 1.5 }}>এই নোট AI-এর লেখা সহায়ক পাঠ, সরকারি বইয়ের লেখা নয়। ভুল থাকতে পারে — বইয়ের সঙ্গে মিলিয়ে নাও।</p>
              <div style={{ marginTop: 10, fontSize: 15.5, lineHeight: 1.6, color: "#1e293b" }}>{parseNoteBlocks(item.note ?? "").map((block, blockIndex) => block.kind === "heading"
                ? <h3 key={blockIndex} style={{ fontSize: 18, fontWeight: 800, color: "#0b2a6b", marginTop: 12 }}>{block.text}</h3>
                : block.kind === "bullet" ? <p key={blockIndex} style={{ display: "flex", gap: 8, marginTop: 3 }}><span style={{ color: "#1d4ed8", fontWeight: 800 }}>•</span><span>{block.text}</span></p>
                : <p key={blockIndex} style={{ marginTop: 3 }}>{block.text}</p>)}</div>
            </BrandedPdfPage>)}
          </div>
        </>}
    </main>
  </AppLayout>;
}
