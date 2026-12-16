import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { GUIDE_COMPANIES } from "@/lib/guideCatalog";
import { formatBoardPaperTitle, type BoardPaperType } from "@/lib/boardPaperTitle";

const BOARDS = ["ঢাকা", "কুমিল্লা", "রাজশাহী", "চট্টগ্রাম", "বরিশাল", "সিলেট", "দিনাজপুর", "যশোর", "ময়মনসিংহ", "মাদ্রাসা"];
const MAX_PDF_BYTES = 50 * 1024 * 1024;

export default function AdminPdfDocuments() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"guide_paper" | "board_paper">("guide_paper");
  const [paperType, setPaperType] = useState<BoardPaperType>("mixed");
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState(GUIDE_COMPANIES[0]?.name ?? "Made Easy");
  const [board, setBoard] = useState(BOARDS[0]);
  const [year, setYear] = useState("");
  const [studentClass, setStudentClass] = useState("9");
  const [educationType, setEducationType] = useState("school");
  const [subject, setSubject] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [verified, setVerified] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [published, setPublished] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const { data: books = [] } = useQuery({
    queryKey: ["admin-pdf-books", studentClass, educationType],
    queryFn: async () => {
      const { data, error } = await supabase.from("school_books").select("id,title,classes,education_type").contains("classes", [Number(studentClass)]).eq("education_type", educationType).order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["admin-pdf-documents"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pdf_documents").select("id,kind,title,provider,board,year,subject,student_class,education_type,verified,published").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!file || file.type !== "application/pdf" || file.size > MAX_PDF_BYTES) throw new Error("সর্বোচ্চ ৫০ MB-এর একটি PDF বেছে নাও।");
      if (!title.trim() || !subject || !sourceUrl.startsWith("https://")) throw new Error("Title, বিষয় ও HTTPS উৎস দাও।");
      if (!authorized) throw new Error("ফাইলটি ব্যবহারের অনুমতি আছে নিশ্চিত করতে হবে।");
      if (published && !verified) throw new Error("প্রকাশের আগে মূল প্রশ্নপত্র যাচাই করো।");
      const savedTitle = kind === "board_paper" ? formatBoardPaperTitle(title, paperType) : title.trim();
      const path = `papers/${crypto.randomUUID()}.pdf`;
      const { error: uploadError } = await supabase.storage.from("education-pdfs").upload(path, file, { contentType: "application/pdf", upsert: false });
      if (uploadError) throw uploadError;
      const { error } = await supabase.rpc("admin_create_pdf_document", {
        _kind: kind, _title: savedTitle, _provider: kind === "guide_paper" ? provider : null,
        _board: kind === "board_paper" ? board : null, _year: year ? Number(year) : null,
        _subject: subject, _student_class: Number(studentClass), _education_type: educationType,
        _storage_path: path, _file_name: file.name, _file_size: file.size,
        _source_url: sourceUrl.trim(), _authorization_confirmed: authorized,
        _verified: verified, _published: published,
      });
      if (error) {
        await supabase.storage.from("education-pdfs").remove([path]);
        throw error;
      }
    },
    onSuccess: async () => {
      toast({ title: published ? "PDF প্রকাশিত" : "PDF খসড়া সংরক্ষিত" });
      setTitle(""); setYear(""); setSubject(""); setSourceUrl(""); setVerified(false); setAuthorized(false); setPublished(false); setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      await queryClient.invalidateQueries({ queryKey: ["admin-pdf-documents"] });
      await queryClient.invalidateQueries({ queryKey: ["pdf-documents"] });
    },
    onError: (error) => toast({ title: "PDF সংরক্ষণ হয়নি", description: error.message, variant: "destructive" }),
  });

  const status = useMutation({
    mutationFn: async ({ id, nextVerified, nextPublished }: { id: string; nextVerified: boolean; nextPublished: boolean }) => {
      const { error } = await supabase.rpc("admin_set_pdf_document_status", { _id: id, _verified: nextVerified, _published: nextPublished });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-pdf-documents"] });
      await queryClient.invalidateQueries({ queryKey: ["pdf-documents"] });
    },
    onError: (error) => toast({ title: "Status বদলায়নি", description: error.message, variant: "destructive" }),
  });

  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };

  return <section className="mx-auto max-w-6xl space-y-5 border-b border-border px-4 py-6" aria-label="গাইড ও বোর্ড প্রশ্নপত্র PDF ব্যবস্থাপনা">
    <div><h2 className="text-lg font-bold">অনুমোদিত গাইড ও বোর্ড প্রশ্নপত্র PDF</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">আসল PDF, উৎস ও প্রকাশের অনুমতি যাচাই করে আপলোড করো। Guide Class 1–9 এবং Board Paper Class 10-এর জন্য।</p></div>
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2">
      <Select value={kind} onValueChange={(value: "guide_paper" | "board_paper") => { setKind(value); setStudentClass(value === "board_paper" ? "10" : "9"); setSubject(""); }}><SelectTrigger aria-label="PDF ধরন"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="guide_paper">গাইড প্রশ্নপত্র</SelectItem><SelectItem value="board_paper">বোর্ড প্রশ্নপত্র</SelectItem></SelectContent></Select>
      <Input aria-label="PDF title" placeholder="সম্পূর্ণ প্রশ্নপত্রের title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={kind === "board_paper" ? 160 : 180} required />
      {kind === "board_paper" && <Select value={paperType} onValueChange={(value: BoardPaperType) => setPaperType(value)}><SelectTrigger aria-label="বোর্ড প্রশ্নপত্রের ধরন"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mcq">বহুনির্বাচনী · MCQ</SelectItem><SelectItem value="cq">সৃজনশীল · CQ</SelectItem><SelectItem value="mixed">MCQ + CQ একসঙ্গে</SelectItem></SelectContent></Select>}
      {kind === "guide_paper" ? <Select value={provider} onValueChange={setProvider}><SelectTrigger aria-label="গাইড কোম্পানি"><SelectValue /></SelectTrigger><SelectContent>{GUIDE_COMPANIES.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent></Select> : <Select value={board} onValueChange={setBoard}><SelectTrigger aria-label="শিক্ষা বোর্ড"><SelectValue /></SelectTrigger><SelectContent>{BOARDS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>}
      <Input aria-label="প্রশ্নপত্রের বছর" type="number" min="1900" max="2100" placeholder="বছর (ঐচ্ছিক)" value={year} onChange={(e) => setYear(e.target.value)} />
      <Select value={studentClass} onValueChange={(value) => { setStudentClass(value); setSubject(""); }} disabled={kind === "board_paper"}><SelectTrigger aria-label="PDF Class"><SelectValue /></SelectTrigger><SelectContent>{Array.from({ length: kind === "board_paper" ? 1 : 9 }, (_, index) => kind === "board_paper" ? 10 : index + 1).map((value) => <SelectItem key={value} value={String(value)}>Class {value}</SelectItem>)}</SelectContent></Select>
      <Select value={educationType} onValueChange={(value) => { setEducationType(value); setSubject(""); }}><SelectTrigger aria-label="School বা Madrasa"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="school">School</SelectItem><SelectItem value="madrasa">Madrasa</SelectItem></SelectContent></Select>
      <Select value={subject} onValueChange={setSubject}><SelectTrigger aria-label="PDF বিষয়"><SelectValue placeholder="বই/বিষয় বেছে নাও" /></SelectTrigger><SelectContent>{books.map((book) => <SelectItem key={book.id} value={book.title}>{book.title}</SelectItem>)}</SelectContent></Select>
      <Input aria-label="PDF যাচাইয়ের উৎস" type="url" placeholder="https://মূল-উৎস" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} required />
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground md:col-span-2"><FileUp className="h-4 w-4" />{file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : "আসল PDF বেছে নাও (সর্বোচ্চ ৫০ MB)"}<input ref={fileRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required /></label>
      <label className="flex items-center gap-2 text-xs"><Checkbox checked={authorized} onCheckedChange={(value) => setAuthorized(value === true)} />এই PDF সংরক্ষণ ও শিক্ষার্থীদের দেখানোর অনুমতি আছে</label>
      <label className="flex items-center gap-2 text-xs"><Checkbox checked={verified} onCheckedChange={(value) => setVerified(value === true)} />মূল উৎসের সঙ্গে প্রশ্নপত্র মিলিয়েছি</label>
      <label className="flex items-center gap-2 text-xs"><Checkbox checked={published} onCheckedChange={(value) => setPublished(value === true)} />শিক্ষার্থীদের জন্য প্রকাশ</label>
      <Button type="submit" disabled={save.isPending || !file || !subject || !authorized || (published && !verified)}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}PDF সংরক্ষণ</Button>
    </form>
    <div className="space-y-2"><h3 className="text-sm font-bold">সংরক্ষিত PDF · {documents.length}</h3>{isLoading ? <p className="text-xs text-muted-foreground">লোড হচ্ছে…</p> : documents.length === 0 ? <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো PDF আপলোড হয়নি।</p> : documents.map((document) => <article key={document.id} className="flex flex-wrap items-center gap-2 border-b border-border py-3 text-xs"><div className="min-w-0 flex-1"><p className="font-bold">{document.title}</p><p className="mt-1 text-muted-foreground">{document.kind === "guide_paper" ? document.provider : document.board} · Class {document.student_class} · {document.education_type} · {document.subject}{document.year ? ` · ${document.year}` : ""}</p></div><span className="text-[10px] font-semibold text-muted-foreground">{document.published ? "প্রকাশিত" : "খসড়া"}</span><Button type="button" size="sm" variant="ghost" disabled={status.isPending || document.published} onClick={() => status.mutate({ id: document.id, nextVerified: !document.verified, nextPublished: false })}>{document.verified ? "যাচাই সরাও" : "যাচাই করেছি"}</Button><Button type="button" size="sm" variant="outline" disabled={status.isPending || (!document.published && !document.verified)} onClick={() => status.mutate({ id: document.id, nextVerified: document.verified, nextPublished: !document.published })}>{document.published ? "আনপাবলিশ" : "প্রকাশ"}</Button></article>)}</div>
  </section>;
}
