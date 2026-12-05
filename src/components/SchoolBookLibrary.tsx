import { useState } from "react";
import { ArrowLeft, BookOpen, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { schoolBookCover } from "@/data/schoolBookCovers";

export default function SchoolBookLibrary({ questions = false }: { questions?: boolean }) {
  const navigate = useNavigate();
  const { studentClass, books, loading, error, reload } = useSchoolLibrary();
  const [search, setSearch] = useState("");
  const filtered = books.filter((book) => book.title.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
  return <AppLayout wide>
    <header className="header-dark flex items-center gap-3 px-5 py-6"><Button variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="text-primary-foreground"><ArrowLeft /></Button>
      <div><h1 className="text-xl font-bold text-primary-foreground">{questions ? "প্রশ্ন ও বই" : "সকল বই"}</h1><p className="text-xs text-primary-foreground/80">{studentClass ? `Class ${studentClass} · NCTB ২০২৬ · বাংলা মাধ্যম` : "তোমার পাঠ্যবই"}</p></div><BookOpen className="ml-auto text-primary-foreground" />
    </header>
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="বই খুঁজো" placeholder="বই বা বিষয় খুঁজো…" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-10" /></div>
      {loading ? <p role="status" className="text-muted-foreground">বই লোড হচ্ছে…</p> : error ? <div role="alert"><p className="text-destructive">{error}</p><Button variant="outline" onClick={reload}>আবার চেষ্টা করো</Button></div> : !studentClass ? <div className="space-y-3 py-10 text-center"><p className="text-foreground">তোমার ক্লাস নির্বাচন করা হয়নি।</p><Button onClick={() => navigate("/profile")}>প্রোফাইলে ক্লাস নির্বাচন করো</Button></div> : <>
        <p className="text-sm text-muted-foreground">{filtered.length}টি বই · Class {studentClass}</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {filtered.map((book) => <Button key={book.id} variant="ghost" onClick={() => navigate(`/book-options?bookId=${encodeURIComponent(book.id)}${questions ? "&view=questions" : ""}`)} className="school-book-card h-auto min-w-0 flex-col gap-2 whitespace-normal rounded-lg border border-border bg-card p-3 text-left shadow-card">
            <img src={schoolBookCover(book.title)} alt="" className="aspect-[3/4] w-full object-contain" loading="lazy" />
            <span className="w-full text-xs font-bold leading-relaxed text-foreground">{book.title}</span><span className="w-full text-[10px] text-muted-foreground">Class {studentClass} · ২০২৬</span>
          </Button>)}
        </div>
        {filtered.length === 0 && <p className="py-8 text-center text-muted-foreground">এই নামে কোনো বই পাওয়া যায়নি।</p>}
      </>}
    </main>
  </AppLayout>;
}