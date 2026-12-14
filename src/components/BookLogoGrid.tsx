import SchoolBookLogo from "@/components/SchoolBookLogo";
import { Button } from "@/components/ui/button";

type GridBook = { id: string; title: string };

/** Every book as a logo card; used by Test Paper, Exam and 3D Learning Lab. */
export default function BookLogoGrid({ books, studentClass, onSelect, note }: { books: GridBook[]; studentClass: number | string | null | undefined; onSelect: (book: GridBook) => void; note?: (book: GridBook) => string | null }) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="বই বেছে নাও">
    {books.map((book) => {
      const extra = note?.(book) ?? null;
      return <li key={book.id}><Button type="button" variant="ghost" aria-label={book.title} onClick={() => onSelect(book)} className="school-book-card h-auto w-full min-w-0 flex-col gap-2 whitespace-normal rounded-lg border border-border bg-card p-3 text-left shadow-card">
        <SchoolBookLogo title={book.title} studentClass={studentClass} className="aspect-[3/4] !h-auto !w-full" />
        <span className="w-full text-xs font-bold leading-relaxed text-foreground">{book.title}</span>
        {extra && <span className="w-full text-[10px] text-muted-foreground">{extra}</span>}
      </Button></li>;
    })}
  </ul>;
}
