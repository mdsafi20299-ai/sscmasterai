import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { SchoolBook, SchoolSection } from "@/hooks/useSchoolLibrary";
import SchoolSectionBulkImport from "@/components/admin/SchoolSectionBulkImport";

export default function AdminSchoolLibrary() {
  const { toast } = useToast();
  const [books, setBooks] = useState<SchoolBook[]>([]);
  const [sections, setSections] = useState<SchoolSection[]>([]);
  const [content, setContent] = useState<{ id: string; title: string; kind: string }[]>([]);
  const [bookId, setBookId] = useState("");
  const [type, setType] = useState<"chapter" | "topic">("chapter");
  const [parent, setParent] = useState("");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [text, setText] = useState("");
  const [verified, setVerified] = useState(false);
  const [published, setPublished] = useState(false);
  const [contentId, setContentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    void supabase.from("school_books").select("*").order("sort_order").then(({ data }) => setBooks(data ?? []));
    void supabase.from("app_content").select("id,title,kind").in("kind", ["lesson", "question_bank", "quiz", "model_test"]).order("created_at", { ascending: false }).then(({ data }) => setContent(data ?? []));
  }, []);
  useEffect(() => {
    let active = true; setSections([]); setParent("");
    if (!bookId) return;
    void supabase.from("school_book_sections").select("*").eq("book_id", bookId).order("sort_order").then(({ data }) => { if (active) setSections(data ?? []); });
    return () => { active = false; };
  }, [bookId, version]);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !bookId || !title.trim() || !source.startsWith("https://")) return;
    if (published && !window.confirm("উৎসের সঙ্গে মিলিয়ে এই অধ্যায়/টপিক প্রকাশ করবে?")) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_save_school_section", { _book_id: bookId, _title: title, _type: type, _source: source, ...(type === "topic" ? { _parent: parent } : {}), _text: text, _verified: verified, _published: published, _order: sections.length + 1 });
    setBusy(false);
    if (error || !data) { toast({ title: "সংরক্ষণ হয়নি", description: error?.message, variant: "destructive" }); return; }
    setVersion((value) => value + 1); setTitle(""); setText(""); setVerified(false); setPublished(false);
    toast({ title: "অধ্যায়/টপিক সংরক্ষিত" });
  };
  const assign = async () => {
    if (!contentId || !bookId || busy) return;
    if (!window.confirm("এই বিষয়বস্তু বইটির ক্লাসের সঙ্গে যুক্ত করবে?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_assign_school_content", { _content_id: contentId, _book_id: bookId });
    setBusy(false); toast({ title: error ? "যুক্ত হয়নি" : "বই ও ক্লাসের সঙ্গে যুক্ত হয়েছে", ...(error ? { variant: "destructive" as const, description: error.message } : {}) });
  };
  return <section className="mx-auto max-w-6xl space-y-5 border-b border-border px-4 py-6" aria-label="ক্লাসভিত্তিক বই ব্যবস্থাপনা">
    <h2 className="text-lg font-bold text-foreground">NCTB বই · অধ্যায় · প্রশ্ন</h2>
    <Select value={bookId} onValueChange={(value) => { setBookId(value); setSource(books.find((book) => book.id === value)?.source_url ?? ""); }}><SelectTrigger aria-label="পাঠ্যবই নির্বাচন"><SelectValue placeholder="ক্লাসভিত্তিক বই নির্বাচন" /></SelectTrigger><SelectContent>{books.map((book) => <SelectItem key={book.id} value={book.id}>Class {book.classes.join("–")} · {book.education_type === "madrasa" ? "Madrasa" : "School"} · {book.title}</SelectItem>)}</SelectContent></Select>
    <div className="grid gap-6 md:grid-cols-2"><form onSubmit={(event) => void save(event)} className="space-y-3">
      <Select value={type} onValueChange={(value) => setType(value === "topic" ? "topic" : "chapter")}><SelectTrigger aria-label="অধ্যায় অথবা টপিক"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="chapter">অধ্যায়</SelectItem><SelectItem value="topic">টপিক</SelectItem></SelectContent></Select>
      {type === "topic" && <Select value={parent} onValueChange={setParent}><SelectTrigger aria-label="মূল অধ্যায়"><SelectValue placeholder="মূল অধ্যায়" /></SelectTrigger><SelectContent>{sections.filter((section) => section.section_type === "chapter").map((section) => <SelectItem key={section.id} value={section.id}>{section.title}</SelectItem>)}</SelectContent></Select>}
      <Input aria-label="আসল অধ্যায় বা টপিকের নাম" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="আসল অধ্যায়/টপিকের নাম" required />
      <Input aria-label="যাচাইয়ের উৎস" type="url" value={source} onChange={(event) => setSource(event.target.value)} placeholder="https://…" required />
      <Textarea aria-label="অনুমোদিত পাঠ" value={text} onChange={(event) => setText(event.target.value)} placeholder="অনুমোদিত পাঠ বা নিজের ব্যাখ্যা" />
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={verified} onCheckedChange={(value) => setVerified(value === true)} />মূল বইয়ের সঙ্গে মিলিয়ে যাচাই করেছি</label>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={published} onCheckedChange={(value) => setPublished(value === true)} />প্রকাশ</label>
      <Button type="submit" disabled={busy || !bookId || (published && !verified) || (type === "topic" && !parent)}>অধ্যায়/টপিক সংরক্ষণ</Button>
    </form><div className="space-y-3"><h3 className="font-semibold">অধ্যায় ও টপিক</h3>{sections.map((section) => <p key={section.id} className="border-b border-border py-2 text-sm">{section.title} · {section.published && section.verified ? "প্রকাশিত" : "খসড়া"}</p>)}<h3 className="pt-3 font-semibold">বিদ্যমান প্রশ্ন/পাঠ বইয়ের সঙ্গে যুক্ত করো</h3>
      <Select value={contentId} onValueChange={setContentId}><SelectTrigger aria-label="শিক্ষার বিষয়বস্তু নির্বাচন"><SelectValue placeholder="প্রশ্ন, পাঠ বা পরীক্ষা" /></SelectTrigger><SelectContent>{content.map((item) => <SelectItem key={item.id} value={item.id}>{item.kind} · {item.title}</SelectItem>)}</SelectContent></Select>
      <Button variant="outline" onClick={() => void assign()} disabled={busy || !bookId || !contentId}>নির্বাচিত বইয়ে যুক্ত করো</Button>
    </div></div>
    <SchoolSectionBulkImport key={bookId} bookId={bookId} sections={sections} onImported={() => setVersion((value) => value + 1)} />
  </section>;
}