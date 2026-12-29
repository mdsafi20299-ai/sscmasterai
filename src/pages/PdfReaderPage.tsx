import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Eye, FileText, Loader2, Share2, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { useChapterNotes } from "@/hooks/useChapterNotes";
import { parseNoteBlocks } from "@/lib/bookPdf";

const bn = (value: number | string) => String(value).replace(/\d/gu, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

export default function PdfReaderPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const documentId = params.get("documentId") ?? "";
  const { studentClass, books } = useSchoolLibrary();
  const previewRef = useRef<HTMLDivElement>(null);
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const documentQuery = useQuery({
    queryKey: ["in-app-pdf-document", documentId],
    enabled: Boolean(documentId),
    queryFn: async () => {
      const { data, error } = await supabase.from("pdf_documents").select("id,kind,title,provider,board,year,subject,storage_path,file_name,published").eq("id", documentId).eq("published", true).single();
      if (error) throw error;
      const { data: signed, error: signedError } = await supabase.storage.from("education-pdfs").createSignedUrl(data.storage_path, 900);
      if (signedError || !signed?.signedUrl) throw signedError ?? new Error("pdf_url_unavailable");
      return { ...data, signedUrl: signed.signedUrl };
    },
  });
  const document = documentQuery.data;
  const matchingBook = useMemo(() => books.find((book) => book.title.trim().toLowerCase() === document?.subject.trim().toLowerCase()), [books, document?.subject]);
  const chapterQuery = useQuery({
    queryKey: ["in-app-pdf-chapters", matchingBook?.id ?? ""],
    enabled: Boolean(matchingBook?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("school_book_sections").select("id,title,section_type,sort_order").eq("book_id", matchingBook!.id).eq("section_type", "chapter").eq("published", true).eq("verified", true).order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const chapters = chapterQuery.data ?? [];
  const notes = useChapterNotes(chapters.map((chapter) => chapter.id));
  const selected = chapters.find((chapter) => chapter.id === selectedChapterId) ?? chapters[0] ?? null;
  const selectedNote = selected ? notes.notes[selected.id] : undefined;
  const shareDocument = async () => {
    if (!document) return;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: document.signedUrl });
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(document.signedUrl); toast.success("PDF লিংক কপি হয়েছে"); }
      else toast.error("এই ডিভাইসে Share সুবিধা নেই");
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("PDF Share করা যায়নি");
    }
  };

  return <AppLayout wide>
    <header className="header-dark flex flex-wrap items-center gap-2 px-3 py-3 sm:px-4">
      <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft /></Button>
      <div className="min-w-0 flex-1"><p className="text-[10px] text-primary-foreground/70">SSC Master AI · In-app PDF</p><h1 className="truncate text-base font-bold text-primary-foreground">{document?.title ?? "PDF Reader"}</h1></div>
      {document && <div className="flex shrink-0 items-center gap-1.5">
        <Button type="button" size="sm" variant="secondary" onClick={() => previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}><Eye className="h-4 w-4" />Preview</Button>
        <Button asChild type="button" size="sm" variant="secondary"><a href={document.signedUrl} download={document.file_name}><Download className="h-4 w-4" />Download</a></Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => void shareDocument()}><Share2 className="h-4 w-4" />Share</Button>
      </div>}
    </header>
    <main className="mx-auto max-w-6xl space-y-3 px-3 py-4 pb-28 sm:px-5">
      {documentQuery.isLoading ? <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />PDF খোলা হচ্ছে…</p>
      : documentQuery.isError || !document ? <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">এই প্রকাশিত PDF খোলা যায়নি। আবার চেষ্টা করো।</p>
      : <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
          <div className="min-w-0"><p className="text-sm font-bold">{document.provider ?? document.board ?? "SSC Master AI"}</p><p className="text-xs text-muted-foreground">Class {studentClass ?? "—"} · {document.subject} {document.year ? "· " + document.year : ""}</p></div>
          <span className="text-[10px] text-muted-foreground">Preview · Download · Share</span>
        </div>
        <div ref={previewRef} className="scroll-mt-20 overflow-hidden rounded-xl border border-border bg-muted">
          <iframe title={document.title} src={document.signedUrl + "#view=FitH"} className="h-[72vh] min-h-[520px] w-full bg-white" />
        </div>
        <section className="rounded-2xl border border-cyan-500/20 bg-card p-3 shadow-card">
          <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h2 className="text-sm font-bold">অধ্যায়ভিত্তিক AI Summary</h2></div>
          {!matchingBook ? <p className="mt-2 text-xs text-muted-foreground">এই PDF-এর বিষয়ের সঙ্গে মিলে যাওয়া যাচাইকৃত বইয়ের অধ্যায় পাওয়া যায়নি। তাই ভুল অধ্যায় ধরে সারাংশ তৈরি করা হচ্ছে না।</p>
          : chapterQuery.isLoading ? <p role="status" className="mt-2 text-xs text-muted-foreground">অধ্যায় লোড হচ্ছে…</p>
          : chapters.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">এই বিষয়ের যাচাইকৃত অধ্যায় এখনো প্রকাশিত হয়নি।</p>
          : <>
            <div className="fixed left-1 top-1/2 z-30 flex max-h-[58vh] -translate-y-1/2 flex-col gap-1 overflow-y-auto rounded-full border border-cyan-300/30 bg-slate-950/75 p-1.5 shadow-xl backdrop-blur-xl sm:left-2" aria-label="অধ্যায় নির্বাচন">
              {chapters.map((chapter, index) => <button key={chapter.id} type="button" aria-label={"অধ্যায় " + (index + 1) + ": " + chapter.title} aria-pressed={(selected?.id ?? "") === chapter.id} onClick={() => { setSelectedChapterId(chapter.id); setShowSummary(false); }} className={"flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-extrabold " + ((selected?.id ?? "") === chapter.id ? "border-cyan-300 bg-gradient-to-br from-cyan-500 to-blue-600 text-white" : "border-border bg-background text-foreground")}>{bn(index + 1)}</button>)}
            </div>
            <Button type="button" className="mt-2 w-full bg-[linear-gradient(100deg,#ff4d8d_0%,#a855f7_35%,#3b82f6_68%,#22c55e_100%)] text-white" disabled={!selected || selectedNote?.status === "loading"} onClick={() => setShowSummary(true)}> <Sparkles className="h-4 w-4" />এই অধ্যায় Summarize করো</Button>
            {showSummary && selected && <div className="mt-3 rounded-xl border border-primary/20 bg-background p-3"><h3 className="text-sm font-bold">{selected.title}</h3>{selectedNote?.status === "ready" ? <div className="mt-2 space-y-2 text-sm leading-relaxed">{parseNoteBlocks(selectedNote.note ?? "").map((block, index) => block.kind === "heading" ? <h4 key={index} className="font-bold text-primary">{block.text}</h4> : <p key={index}>{block.kind === "bullet" ? "• " : ""}{block.text}</p>)}</div> : <p role="status" className="mt-2 text-xs text-muted-foreground">যাচাইকৃত অধ্যায় ও টপিক থেকে AI সারাংশ তৈরি হচ্ছে…</p>}{selectedNote?.status === "failed" && <Button type="button" size="sm" variant="outline" className="mt-2" onClick={notes.retry}>আবার চেষ্টা করো</Button>}</div>}
          </>}
        </section>
      </>}
    </main>
  </AppLayout>;
}
