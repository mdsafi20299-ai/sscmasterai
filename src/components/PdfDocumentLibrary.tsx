import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, BookmarkCheck, Download, FileText, Loader2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { EducationType, StudentClass } from "@/lib/studentClass";

export type PdfDocumentKind = "guide_paper" | "board_paper";

type Props = {
  kind: PdfDocumentKind;
  studentClass: StudentClass;
  educationType: EducationType;
  subject: string;
  provider?: string;
};

export default function PdfDocumentLibrary({ kind, studentClass, educationType, subject, provider }: Props) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState("");
  const savedKey = `ssc_saved_pdf_documents_${studentClass}_${educationType}`;
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(savedKey) ?? "[]") as string[]; }
    catch { return []; }
  });
  useEffect(() => {
    try { setSavedIds(JSON.parse(localStorage.getItem(savedKey) ?? "[]") as string[]); }
    catch { setSavedIds([]); }
  }, [savedKey]);
  const toggleSaved = (id: string) => {
    const next = savedIds.includes(id) ? savedIds.filter((item) => item !== id) : [...savedIds, id];
    setSavedIds(next);
    try { localStorage.setItem(savedKey, JSON.stringify(next)); }
    catch { toast({ title: "Save করা যায়নি", description: "ডিভাইসের storage space যাচাই করো।", variant: "destructive" }); }
  };
  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ["pdf-documents", kind, studentClass, educationType, subject, provider ?? ""],
    queryFn: async () => {
      let query = supabase.from("pdf_documents").select("id,kind,title,provider,board,year,subject,storage_path,file_name,source_url,published").eq("kind", kind).eq("student_class", studentClass).eq("education_type", educationType).eq("subject", subject).eq("published", true).order("year", { ascending: false }).order("title");
      if (provider) query = query.eq("provider", provider);
      const { data, error: queryError } = await query;
      if (queryError) throw queryError;
      return data ?? [];
    },
  });

  const openDocument = async (id: string, path: string, downloadName?: string) => {
    setBusyId(id);
    const popup = window.open("", "_blank");
    try {
      const { data, error: signError } = await supabase.storage.from("education-pdfs").createSignedUrl(path, 60, downloadName ? { download: downloadName } : undefined);
      if (signError || !data?.signedUrl) throw signError ?? new Error("missing_signed_url");
      if (popup) popup.location.href = data.signedUrl;
      else window.location.assign(data.signedUrl);
    } catch {
      popup?.close();
      toast({ title: "PDF খোলা যায়নি", description: "অনুমতি বা ইন্টারনেট যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
    } finally { setBusyId(""); }
  };

  const shareDocument = async (id: string, path: string, title: string) => {
    setBusyId(id);
    try {
      const { data, error: signError } = await supabase.storage.from("education-pdfs").createSignedUrl(path, 300);
      if (signError || !data?.signedUrl) throw signError ?? new Error("missing_signed_url");
      if (navigator.share) await navigator.share({ title, text: "SSC Master AI PDF", url: data.signedUrl });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(data.signedUrl);
        toast({ title: "Share link কপি হয়েছে", description: "লিংকটি ৫ মিনিটের জন্য কাজ করবে।" });
      } else {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (cause) {
      if ((cause as Error).name !== "AbortError") toast({ title: "Share করা যায়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
    } finally { setBusyId(""); }
  };

  return <section className="space-y-3" aria-label={kind === "guide_paper" ? "অনুমোদিত গাইড PDF" : "বোর্ড প্রশ্নপত্র PDF"}>
    <div className="border-b border-border pb-3"><h2 className="flex items-center gap-2 text-sm font-bold"><FileText className="h-4 w-4 text-primary" />{kind === "guide_paper" ? "অনুমোদিত গাইড PDF" : "বোর্ড প্রশ্নপত্র PDF"}</h2><p className="mt-1 text-[11px] text-muted-foreground">শুধু যাচাইকৃত ও প্রকাশের অনুমতি নিশ্চিত করা ফাইল দেখানো হয়।</p></div>
    {isLoading ? <p role="status" className="py-3 text-xs text-muted-foreground">PDF খোঁজা হচ্ছে…</p> : error ? <p role="alert" className="py-3 text-xs text-destructive">PDF তালিকা আনা যায়নি।</p> : documents.length === 0 ? <p className="border-y border-border py-4 text-xs leading-relaxed text-muted-foreground">এই বিষয়ে এখনো অনুমোদিত PDF প্রকাশিত হয়নি। ইন্টারনেট থেকে অনুমতিহীন কপি যোগ করা হয় না।</p> : <div className="grid gap-3 sm:grid-cols-2">{documents.map((document) => <article key={document.id} className="rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span><div className="min-w-0"><h3 className="text-sm font-bold leading-relaxed">{document.title}</h3><p className="mt-1 text-[10px] text-muted-foreground">{document.provider ?? document.board ?? document.subject}{document.year ? ` · ${document.year}` : ""}</p></div></div>
      <div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" onClick={() => navigate("/pdf-reader?documentId=" + encodeURIComponent(document.id))}><FileText className="h-4 w-4" />অ্যাপের ভিতরে PDF পড়ো</Button><Button type="button" size="sm" variant={savedIds.includes(document.id) ? "secondary" : "outline"} onClick={() => toggleSaved(document.id)}>{savedIds.includes(document.id) ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{savedIds.includes(document.id) ? "Saved" : "Save"}</Button><Button type="button" size="sm" variant="outline" disabled={busyId === document.id} onClick={() => void openDocument(document.id, document.storage_path, document.file_name)}>{busyId === document.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}ডাউনলোড</Button><Button type="button" size="sm" variant="outline" disabled={busyId === document.id} onClick={() => void shareDocument(document.id, document.storage_path, document.title)}><Share2 className="h-4 w-4" />Share</Button></div>
      <a href={document.source_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[10px] text-primary underline underline-offset-2">যাচাইয়ের উৎস</a>
    </article>)}</div>}
  </section>;
}
