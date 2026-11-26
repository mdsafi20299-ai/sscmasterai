import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Search } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { BOOKS, type BookCategory } from "@/data/bookLogos";

const TABS: { id: BookCategory | "all"; label: string; icon: string }[] = [
  { id: "all", label: "সকল", icon: "📚" },
  { id: "common", label: "সাধারণ", icon: "📘" },
  { id: "science", label: "বিজ্ঞান", icon: "🔬" },
  { id: "arts", label: "মানবিক", icon: "🎭" },
  { id: "commerce", label: "ব্যবসায়", icon: "💼" },
];

const BOARDS = ["ঢাকা", "চট্টগ্রাম", "রাজশাহী", "যশোর", "কুমিল্লা", "সিলেট", "বরিশাল", "দিনাজপুর", "ময়মনসিংহ"];
const YEARS = ["2025", "2024", "2023", "2022", "2021", "2020", "2019"];
const INSTITUTIONS = ["স্কুল", "কলেজ", "মাদ্রাসা"];

const AllBooksPage = () => {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const initGroup = sp.get("group") as BookCategory | null;
  const flow = sp.get("flow") || "";
  const [cat, setCat] = useState<BookCategory | "all">(initGroup ?? "all");
  const [q, setQ] = useState("");
  const [board, setBoard] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [inst, setInst] = useState<string>("");

  useEffect(() => { if (initGroup) setCat(initGroup); }, [initGroup]);

  const showAdvanced = flow === "test-paper";
  const isMarked = flow === "marked";

  const books = BOOKS.filter((b) => (cat === "all" || b.category === cat) && (!q || b.name.includes(q) || b.nameEn.toLowerCase().includes(q.toLowerCase())));

  const openBook = (bookName: string) => {
    const params = new URLSearchParams();
    params.set("book", bookName);
    if (flow === "marked") params.set("flow", "marked");
    else if (flow === "test-paper") params.set("flow", "test-paper");
    navigate(`/book-options?${params.toString()}`);
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-12 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">
          {isMarked ? "📖 দাগানো বই" : showAdvanced ? "📝 Test Paper" : "📚 সকল বই"} ({books.length})
        </h1>
        <p className="text-[11px] text-primary-foreground/80 mt-0.5">
          {showAdvanced ? "বই → বিষয় → টপিক → সাল → বোর্ড → প্রতিষ্ঠান" : "বই সিলেক্ট করো → বিস্তারিত প্রশ্ন পাবে"}
        </p>
        <div className="mt-3 flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-elevated">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="বই খুঁজো..." className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground" />
        </div>
      </div>

      <div className="px-5 -mt-6 pb-6">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setCat(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                cat === t.id ? "gradient-primary text-primary-foreground shadow-card" : "bg-card text-foreground border border-border"
              }`}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>

        {showAdvanced && (
          <div className="mt-3 bg-card rounded-2xl p-3 shadow-card border border-border space-y-2">
            <FilterRow label="বোর্ড" value={board} setValue={setBoard} options={BOARDS} />
            <FilterRow label="সাল" value={year} setValue={setYear} options={YEARS} />
            <FilterRow label="প্রতিষ্ঠান" value={inst} setValue={setInst} options={INSTITUTIONS} />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-4">
          {books.map((b, i) => (
            <motion.button key={b.id}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i * 0.02, 0.4) }}
              onClick={() => openBook(b.name)}
              className="rainbow-border rounded-2xl p-3 flex flex-col items-center gap-2 active:scale-[0.96] bg-card">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-muted/60 to-muted/20 flex items-center justify-center shadow-card">
                <img src={b.logo} alt={b.name} loading="lazy" className="w-20 h-20 object-contain drop-shadow-md" />
              </div>
              <span className="text-[11px] font-semibold text-foreground text-center leading-tight line-clamp-2">{b.name}</span>
            </motion.button>
          ))}
        </div>
        {books.length === 0 && <p className="text-center text-sm text-muted-foreground mt-10">কোনো বই পাওয়া যায়নি</p>}
      </div>
    </AppLayout>
  );
};

const FilterRow = ({ label, value, setValue, options }: { label: string; value: string; setValue: (v: string) => void; options: string[] }) => (
  <div>
    <p className="text-[10px] font-semibold text-muted-foreground mb-1">{label}</p>
    <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
      <button onClick={() => setValue("")}
        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 ${
          !value ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"
        }`}>সব</button>
      {options.map((o) => (
        <button key={o} onClick={() => setValue(o)}
          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 ${
            value === o ? "gradient-primary text-primary-foreground" : "bg-muted text-foreground"
          }`}>{o}</button>
      ))}
    </div>
  </div>
);

export default AllBooksPage;
