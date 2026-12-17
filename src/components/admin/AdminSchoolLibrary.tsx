import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { SchoolBook, SchoolSection } from "@/hooks/useSchoolLibrary";
import SchoolSectionBulkImport from "@/components/admin/SchoolSectionBulkImport";
import SchoolBookManager from "@/components/admin/SchoolBookManager";
import { schoolSectionDraftSchema } from "@/lib/schoolLibraryManagement";
import { officialBookSource } from "@/lib/officialBookSources";

export default function AdminSchoolLibrary() {
  const { toast } = useToast(); const client = useQueryClient();
  const [bookId, setBookId] = useState(""); const [bookEditor, setBookEditor] = useState(false);
  const [editing, setEditing] = useState<SchoolSection | null>(null);
  const [type, setType] = useState<"chapter" | "topic">("chapter"); const [parent, setParent] = useState("");
  const [title, setTitle] = useState(""); const [source, setSource] = useState(""); const [text, setText] = useState("");
  const [page, setPage] = useState(""); const [order, setOrder] = useState(0);
  const [verified, setVerified] = useState(false); const [published, setPublished] = useState(false); const [contentId, setContentId] = useState("");
  const booksQuery = useQuery({ queryKey: ["admin-school-books"], queryFn: async () => {
    const all: SchoolBook[] = []; for (;;) { const { data, error } = await supabase.from("school_books").select("*").order("sort_order").order("id").range(all.length, all.length + 249); if (error) throw error; if (!data?.length) break; all.push(...data); } return all;
  }});
  const books = booksQuery.data ?? []; const book = books.find((b) => b.id === bookId);
  const sectionsQuery = useQuery({ queryKey: ["admin-school-sections", bookId], enabled: Boolean(bookId), queryFn: async () => {
    const all: SchoolSection[] = []; for (;;) { const { data, error } = await supabase.from("school_book_sections").select("*").eq("book_id", bookId).order("sort_order").order("id").range(all.length, all.length + 249); if (error) throw error; if (!data?.length) break; all.push(...data); } return all;
  }}); const sections = sectionsQuery.data ?? [];
  const contentQuery = useQuery({ queryKey: ["admin-school-assignable-content"], queryFn: async () => { const { data, error } = await supabase.from("app_content").select("id,title,kind").in("kind", ["lesson", "question_bank", "quiz", "model_test"]).order("created_at", { ascending: false }).order("id").limit(100); if (error) throw error; return data ?? []; }});
  const refresh = () => client.invalidateQueries();
  const reset = () => { setEditing(null); setTitle(""); setText(""); setPage(""); setParent(""); setType("chapter"); setVerified(false); setPublished(false); setOrder(sections.length + 1); };
  const fail = (error: Error) => toast({ title: "পরিবর্তন সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
  const save = useMutation({ mutationFn: async () => {
    const draft = schoolSectionDraftSchema.parse({ title, type, source, parent, page: page === "" ? null : Number(page), order, verified, published });
    const { data, error } = await supabase.rpc("admin_upsert_school_section", { _book_id: bookId, _id: editing?.id ?? null, _title: draft.title, _type: draft.type, _source: draft.source, _parent: type === "topic" ? parent : null, _page: draft.page, _text: text, _verified: verified, _published: published, _order: order }); if (error) throw error; return data;
  }, onSuccess: async () => { await refresh(); reset(); toast({ title: "অধ্যায়/টপিক সংরক্ষিত" }); }, onError: fail });
  const archive = useMutation({ mutationFn: async (sectionId: string | null) => { const { error } = await supabase.rpc("admin_archive_school_item", { _book_id: bookId, _section_id: sectionId }); if (error) throw error; }, onSuccess: async () => { await refresh(); reset(); toast({ title: "শিক্ষার্থীর তালিকা থেকে সরানো হয়েছে", description: "মূল রেকর্ড আছে; যাচাই করে আবার প্রকাশ করা যাবে।" }); }, onError: fail });
  const assign = useMutation({ mutationFn: async () => { const { error } = await supabase.rpc("admin_assign_school_content", { _content_id: contentId, _book_id: bookId }); if (error) throw error; }, onSuccess: async () => { await refresh(); toast({ title: "বই ও ক্লাসের সঙ্গে যুক্ত হয়েছে" }); }, onError: fail });
  const edit = (section: SchoolSection) => { setEditing(section); setType(section.section_type === "topic" ? "topic" : "chapter"); setParent(section.parent_id ?? ""); setTitle(section.title); setSource(section.source_url); setText(section.lesson_text ?? ""); setPage(section.page_start?.toString() ?? ""); setOrder(section.sort_order); setVerified(false); setPublished(section.published); };
  const submit = (event: FormEvent) => { event.preventDefault(); if (!published || window.confirm("সরকারি PDF-এর সঙ্গে নাম ও পৃষ্ঠা মিলিয়ে প্রকাশ করবে?")) save.mutate(); };
  const busy = save.isPending || archive.isPending || assign.isPending;
  const original = book ? officialBookSource(book) : null;
  return <section className="mx-auto max-w-6xl space-y-5 border-b border-border px-4 py-6" aria-label="ক্লাসভিত্তিক বই ব্যবস্থাপনা">
    <h2 className="text-lg font-bold text-foreground">NCTB বই · অধ্যায় · প্রশ্ন</h2>
    <Button variant="outline" onClick={() => { setBookId(""); reset(); setBookEditor(true); }}>নতুন বই যোগ করো</Button>
    {booksQuery.isLoading && <p role="status">বই আনা হচ্ছে…</p>}{booksQuery.isError && <p role="alert">বই আনা যায়নি। <Button onClick={() => void booksQuery.refetch()}>আবার চেষ্টা করো</Button></p>}
    <Select value={bookId} onValueChange={(value) => { setBookId(value); reset(); setBookEditor(false); setSource(books.find((b) => b.id === value)?.source_url ?? ""); }}><SelectTrigger aria-label="পাঠ্যবই নির্বাচন"><SelectValue placeholder="ক্লাসভিত্তিক বই নির্বাচন" /></SelectTrigger><SelectContent>{books.map((b) => <SelectItem key={b.id} value={b.id}>Class {b.classes.join("–")} · {b.education_type === "madrasa" ? "Madrasa" : "School"} · {b.title}{!b.published ? " · অপ্রকাশিত" : ""}</SelectItem>)}</SelectContent></Select>
    {book && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setBookEditor(!bookEditor)}>বই সংশোধন করো</Button><Button variant="destructive" disabled={busy} onClick={() => { if (window.confirm("বইটি শিক্ষার্থীর তালিকা থেকে সরাবে? মূল তথ্য মুছবে না।")) archive.mutate(null); }}>বই তালিকা থেকে সরাও</Button><Button asChild variant="secondary"><a href={book.read_url || original?.readUrl || book.source_url} target="_blank" rel="noopener noreferrer">আসল সরকারি PDF দেখো</a></Button></div>}
    {bookEditor && <SchoolBookManager key={bookId || "new"} book={book} onSaved={(id) => { setBookId(id); setBookEditor(false); }} />}
    {book && <><div className="grid gap-6 md:grid-cols-2"><form onSubmit={submit} className="space-y-3" aria-label="অধ্যায় যোগ ও সংশোধন">
      <h3 className="font-semibold">{editing ? "অধ্যায়/টপিক সংশোধন" : "অধ্যায়/টপিক যোগ"}</h3>
      <Select value={type} disabled={Boolean(editing)} onValueChange={(value) => { setType(value === "topic" ? "topic" : "chapter"); setVerified(false); }}><SelectTrigger aria-label="অধ্যায় অথবা টপিক"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="chapter">অধ্যায়</SelectItem><SelectItem value="topic">টপিক</SelectItem></SelectContent></Select>
      {type === "topic" && <Select value={parent} onValueChange={(value) => { setParent(value); setVerified(false); }}><SelectTrigger aria-label="মূল অধ্যায়"><SelectValue placeholder="মূল অধ্যায়" /></SelectTrigger><SelectContent>{sections.filter((s) => s.section_type === "chapter").map((s) => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}</SelectContent></Select>}
      <Input aria-label="আসল অধ্যায় বা টপিকের নাম" value={title} onChange={(e) => { setTitle(e.target.value); setVerified(false); }} placeholder="আসল অধ্যায়/টপিকের নাম" required />
      <Input aria-label="যাচাইয়ের উৎস" type="url" value={source} onChange={(e) => { setSource(e.target.value); setVerified(false); }} placeholder="https://…" required />
      <div className="grid grid-cols-2 gap-3"><Input aria-label="বইয়ের ছাপা পৃষ্ঠা" type="number" min={1} max={5000} value={page} placeholder="বইয়ের ছাপা পৃষ্ঠা" onChange={(e) => { setPage(e.target.value); setVerified(false); }} /><Input aria-label="অধ্যায়ের ক্রম" type="number" min={0} value={order} onChange={(e) => setOrder(Number(e.target.value))} /></div>
      <Textarea aria-label="অনুমোদিত পাঠ" value={text} onChange={(e) => { setText(e.target.value); setVerified(false); }} placeholder="অনুমোদিত পাঠ বা নিজের ব্যাখ্যা" />
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={verified} onCheckedChange={(v) => setVerified(v === true)} />মূল PDF-এর নাম ও ছাপা পৃষ্ঠা মিলিয়েছি</label>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} />প্রকাশ</label>
      <p className="text-xs text-muted-foreground">প্রকাশের আগে মূল PDF ও ছাপা পৃষ্ঠা যাচাই বাধ্যতামূলক। সংশোধনে আগের AI নোট বাতিল করে নতুন নোট তৈরি হবে।</p>
      <div className="flex gap-2"><Button type="submit" disabled={busy || (published && (!verified || !page)) || (type === "topic" && !parent)}>অধ্যায়/টপিক সংরক্ষণ</Button>{editing && <Button type="button" variant="outline" onClick={reset}>সংশোধন বাতিল</Button>}</div>
    </form><div className="space-y-3"><h3 className="font-semibold">অধ্যায় ও টপিক</h3>{sectionsQuery.isLoading && <p role="status">অধ্যায় আনা হচ্ছে…</p>}{sectionsQuery.isError && <p role="alert">অধ্যায় আনা যায়নি। <Button onClick={() => void sectionsQuery.refetch()}>আবার চেষ্টা করো</Button></p>}
      {sections.map((s) => <article key={s.id} className="space-y-2 border-b border-border py-3" aria-label={s.title}><p className="text-sm font-medium">{s.title} · {s.published && s.verified ? "প্রকাশিত" : "খসড়া / সরানো"}{s.page_start ? ` · পৃষ্ঠা ${s.page_start}` : ""}</p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => edit(s)}>সংশোধন</Button><Button size="sm" variant="outline" disabled={busy || !s.published} onClick={() => { if (window.confirm("অধ্যায়/টপিকটি সরাবে? অধ্যায়ের টপিকও অপ্রকাশিত হবে; তথ্য মুছবে না।")) archive.mutate(s.id); }}>তালিকা থেকে সরাও</Button></div></article>)}
      <h3 className="pt-3 font-semibold">বিদ্যমান প্রশ্ন/পাঠ বইয়ের সঙ্গে যুক্ত করো</h3>{contentQuery.isError && <p role="alert">পাঠের তালিকা আনা যায়নি।</p>}
      <Select value={contentId} onValueChange={setContentId}><SelectTrigger aria-label="শিক্ষার বিষয়বস্তু নির্বাচন"><SelectValue placeholder="প্রশ্ন, পাঠ বা পরীক্ষা" /></SelectTrigger><SelectContent>{(contentQuery.data ?? []).map((item) => <SelectItem key={item.id} value={item.id}>{item.kind} · {item.title}</SelectItem>)}</SelectContent></Select>
      <Button variant="outline" onClick={() => { if (window.confirm("এই বিষয়বস্তু বইটির ক্লাসের সঙ্গে যুক্ত করবে?")) assign.mutate(); }} disabled={busy || !contentId}>নির্বাচিত বইয়ে যুক্ত করো</Button>
    </div></div><SchoolSectionBulkImport key={bookId} bookId={bookId} sections={sections} onImported={() => void refresh()} /></>}
  </section>;
}
