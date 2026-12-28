import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, CalendarDays, Clock3, Layers3, ListFilter, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import SchoolBookLogo from "@/components/SchoolBookLogo";
import { canAccessBoardQuestions } from "@/lib/schoolAccess";

export default function SchoolBookLibrary({ questions = false }: { questions?: boolean }) {
  const navigate = useNavigate();
  const { studentClass, educationType, educationTypeChosen, books, loading, error, reload } = useSchoolLibrary();
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const subject = params.get("subject") || "all";
  const setSubject = (value: string) => setParams((previous) => { const next = new URLSearchParams(previous); if (value === "all") next.delete("subject"); else next.set("subject", value); return next; }, { replace: true });
  const [edition, setEdition] = useState("all");
  const subjects = useMemo(() => [...new Set(books.map((book) => book.title))].sort((a, b) => a.localeCompare(b, "bn")), [books]);
  const editions = useMemo(() => [...new Set(books.map((book) => String(book.edition)))].sort((a, b) => Number(b) - Number(a)), [books]);
  const filtered = books.filter((book) => {
    const matchesSearch = book.title.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim());
    const matchesSubject = subject === "all" || book.title === subject;
    const matchesEdition = edition === "all" || String(book.edition) === edition;
    return matchesSearch && matchesSubject && matchesEdition;
  });
  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 px-5 py-6"><Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft /></Button>
      <div><h1 className="text-xl font-bold text-primary-foreground">{questions ? "প্রশ্ন ও বই" : "সকল বই"}</h1><p className="text-xs text-primary-foreground/80">{studentClass ? `Class ${studentClass} · ${educationTypeChosen ? `${educationType === "madrasa" ? "Madrasa" : "School"} · NCTB ২০২৬ · বাংলা মাধ্যম` : "School/Madrasa নির্বাচন বাকি"}` : "তোমার পাঠ্যবই"}</p></div><BookOpen className="ml-auto text-primary-foreground" />
    </header>
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      {questions && <section className="space-y-2" aria-label="প্রশ্ন ও বই বাছাই">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger aria-label="বিষয় বেছে নাও" className="h-9 w-40 shrink-0"><ListFilter className="h-4 w-4" /><SelectValue placeholder="বিষয়" /></SelectTrigger>
            <SelectContent><SelectItem value="all">সব বিষয়</SelectItem>{subjects.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={edition} onValueChange={setEdition}>
            <SelectTrigger aria-label="বছর বেছে নাও" className="h-9 w-32 shrink-0"><CalendarDays className="h-4 w-4" /><SelectValue placeholder="বছর" /></SelectTrigger>
            <SelectContent><SelectItem value="all">সব বছর</SelectItem>{editions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
          </Select>
          <Button type="button" variant="outline" size="sm" disabled title="যাচাইকৃত অধ্যায় প্রকাশ হলে চালু হবে" className="h-9"><Layers3 className="h-4 w-4" />উপবিষয়</Button>
          {studentClass && canAccessBoardQuestions(studentClass) && <Button type="button" variant="outline" size="sm" disabled title="যাচাইকৃত বোর্ড প্রশ্ন প্রকাশ হলে চালু হবে" className="h-9">বোর্ড</Button>}
          <Button type="button" variant="outline" size="sm" disabled title="যাচাইকৃত প্রশ্ন প্রকাশ হলে চালু হবে" className="h-9">প্রশ্নের ধরন</Button>
          <Button type="button" variant="outline" size="sm" disabled title="যাচাইকৃত প্রশ্ন প্রকাশ হলে চালু হবে" className="h-9">Basic · CQ · SQ · MCQ</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => navigate("/tracker?tab=revision")} className="h-9"><Clock3 className="h-4 w-4" />রিভিশন</Button>
        </div>
        <p className="text-[11px] text-muted-foreground">বিষয় ও বইয়ের সংস্করণ দিয়ে তালিকা বাছাই করো। যাচাইকৃত অধ্যায় বা প্রশ্ন প্রকাশ না হওয়া পর্যন্ত সেই ফিল্টারগুলো বন্ধ থাকবে।</p>
      </section>}
      <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="বই খুঁজো" placeholder="বই বা বিষয় খুঁজো…" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" /></div>
      {loading ? <p role="status" className="text-muted-foreground">বই লোড হচ্ছে…</p> : error ? <div role="alert"><p className="text-destructive">{error}</p><Button variant="outline" onClick={reload}>আবার চেষ্টা করো</Button></div> : !studentClass ? <div className="space-y-3 py-10 text-center"><p className="text-foreground">তোমার ক্লাস নির্বাচন করা হয়নি।</p><Button onClick={() => navigate("/profile")}>প্রোফাইলে ক্লাস নির্বাচন করো</Button></div> : !educationTypeChosen ? <p className="py-8 text-center text-muted-foreground">School/Madrasa নির্বাচন না করা পর্যন্ত কোনো বই দেখানো হবে না।</p> : <>
        <p className="text-sm text-muted-foreground">{filtered.length}টি বই · Class {studentClass}</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {filtered.map((book) => <Button key={book.id} variant="ghost" onClick={() => navigate(questions ? `/book-options?bookId=${encodeURIComponent(book.id)}&view=questions` : `/book-pdf?bookId=${encodeURIComponent(book.id)}`)} className="school-book-card h-auto min-w-0 flex-col gap-2 whitespace-normal rounded-lg border border-border bg-card p-3 text-left shadow-card">
            <SchoolBookLogo title={book.title} studentClass={studentClass} className="aspect-[3/4] !h-auto !w-full" />
            <span className="w-full text-xs font-bold leading-relaxed text-foreground">{book.title}</span><span className="w-full text-[10px] text-muted-foreground">Class {studentClass} · ২০২৬</span>
          </Button>)}
        </div>
        {books.length === 0 ? <p className="py-8 text-center text-muted-foreground">Class {studentClass} · {educationType === "madrasa" ? "Madrasa" : "School"}-এর বই এখনো যোগ হয়নি। যাচাই করা বই প্রকাশ হলে এখানে দেখাবে।</p> : filtered.length === 0 && <p className="py-8 text-center text-muted-foreground">এই নামে কোনো বই পাওয়া যায়নি।</p>}
      </>}
    </main>
  </AppLayout>;
}