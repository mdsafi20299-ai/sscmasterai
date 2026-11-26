import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, BookOpen, Layers, Brain, Image as ImageIcon, Video, Bot, FileText,
  PenLine, ListChecks, StickyNote, Sigma, BookMarked, RefreshCw, Dumbbell,
  Timer, XCircle, BarChart3, Star, Search, Download, Sparkles, Award, Rocket,
  ChevronRight,
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { BOOKS } from "@/data/bookLogos";

const BOARDS = ["ঢাকা", "চট্টগ্রাম", "রাজশাহী", "যশোর", "কুমিল্লা", "সিলেট", "বরিশাল", "দিনাজপুর", "ময়মনসিংহ"];
const YEARS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015"];

type Mode =
  | "overview" | "chapters" | "topics" | "basic" | "diagram" | "video" | "ai-explain"
  | "board-mcq" | "mcq" | "cq" | "sq" | "important" | "notes" | "formula" | "definition"
  | "revision" | "practice" | "mock" | "mistake" | "performance" | "bookmark"
  | "search" | "download" | "recommend" | "hub";

interface Opt { id: Mode; label: string; icon: any; color: string; }

const OPTIONS: Opt[] = [
  { id: "overview",   label: "📖 Overview",       icon: BookOpen,   color: "from-blue-500 to-indigo-600" },
  { id: "chapters",   label: "📂 Chapter List",   icon: Layers,     color: "from-emerald-500 to-teal-600" },
  { id: "topics",     label: "🧠 Topic List",     icon: Brain,      color: "from-fuchsia-500 to-pink-600" },
  { id: "basic",      label: "📘 Basic Learning", icon: BookMarked, color: "from-sky-500 to-cyan-600" },
  { id: "diagram",    label: "🖼️ Diagram",        icon: ImageIcon,  color: "from-orange-500 to-amber-600" },
  { id: "video",      label: "🎥 Video Learning", icon: Video,      color: "from-red-500 to-rose-600" },
  { id: "ai-explain", label: "🤖 AI Explain",     icon: Bot,        color: "from-violet-500 to-purple-600" },
  { id: "board-mcq",  label: "📑 Board Question", icon: FileText,   color: "from-indigo-500 to-blue-600" },
  { id: "mcq",        label: "📝 MCQ",            icon: ListChecks, color: "from-green-500 to-emerald-600" },
  { id: "cq",         label: "✍️ CQ (সৃজনশীল)",   icon: PenLine,    color: "from-pink-500 to-rose-600" },
  { id: "sq",         label: "📄 SQ (সংক্ষিপ্ত)", icon: FileText,   color: "from-teal-500 to-cyan-600" },
  { id: "important",  label: "📌 Important Q",    icon: Star,       color: "from-yellow-500 to-orange-600" },
  { id: "notes",      label: "📚 Notes",          icon: StickyNote, color: "from-lime-500 to-green-600" },
  { id: "formula",    label: "🔢 Formula",        icon: Sigma,      color: "from-cyan-500 to-blue-600" },
  { id: "definition", label: "📖 Definition",     icon: BookOpen,   color: "from-purple-500 to-fuchsia-600" },
  { id: "revision",   label: "🔄 Revision",       icon: RefreshCw,  color: "from-amber-500 to-yellow-600" },
  { id: "practice",   label: "🧪 Practice",       icon: Dumbbell,   color: "from-rose-500 to-red-600" },
  { id: "mock",       label: "📝 Mock Test",      icon: Timer,      color: "from-blue-600 to-indigo-700" },
  { id: "mistake",    label: "❌ Mistake Book",   icon: XCircle,    color: "from-red-600 to-orange-600" },
  { id: "performance",label: "📊 Performance",    icon: BarChart3,  color: "from-emerald-600 to-green-700" },
  { id: "bookmark",   label: "⭐ Bookmark",       icon: Star,       color: "from-yellow-400 to-amber-500" },
  { id: "search",     label: "🔍 Search",         icon: Search,     color: "from-slate-500 to-gray-600" },
  { id: "download",   label: "📥 Download",       icon: Download,   color: "from-teal-600 to-emerald-700" },
  { id: "recommend",  label: "🎯 AI Suggest",     icon: Sparkles,   color: "from-purple-600 to-pink-600" },
];

const CHAT_MODES: Record<string, string> = {
  basic: "basic", "ai-explain": "ai-explain", diagram: "diagram", video: "video",
  revision: "revision", notes: "notes", formula: "formula", definition: "definition",
  important: "important", recommend: "recommend", overview: "overview",
};
const QTYPES: Record<string, string> = { mcq: "mcq", cq: "cq", sq: "sq", "board-mcq": "mcq", practice: "mcq", mock: "mcq" };

const BookOptionsPage = () => {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const book = sp.get("book") || "";
  const flow = sp.get("flow") || "";
  const isMarked = flow === "marked";

  const bookMeta = useMemo(() => BOOKS.find((b) => b.name === book || b.nameEn === book), [book]);
  const chapters = useMemo(() => Array.from({ length: 15 }, (_, i) => `${i + 1} নম্বর অধ্যায়`), []);
  const progress = 42; // placeholder — later from tracker

  const [selected, setSelected] = useState<Mode | null>(null);
  const [chapter, setChapter] = useState("");
  const [topic, setTopic] = useState("");
  const [board, setBoard] = useState("");
  const [year, setYear] = useState("");

  const openMode = (m: Mode) => {
    if (m === "chapters" || m === "topics" || m === "search" || m === "download" || m === "bookmark" || m === "mistake" || m === "performance") {
      // still route to chat with mode marker — no separate pages yet
      const p = new URLSearchParams({ subject: book, mode: m });
      navigate(`/chat?${p.toString()}`);
      return;
    }
    setSelected(m);
  };

  const handleGo = () => {
    if (!selected) return;
    const params = new URLSearchParams();
    params.set("subject", book);
    if (chapter) params.set("chapter", chapter);
    if (topic) params.set("topic", topic);
    params.set("board", board || "ঢাকা");
    if (year) params.set("year", year);
    if (isMarked) params.set("mode", "marked");
    else if (QTYPES[selected]) params.set("qtype", QTYPES[selected]);
    else params.set("mode", CHAT_MODES[selected] || selected);
    navigate(`/chat?${params.toString()}`);
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-14 rounded-b-[28px] relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary-foreground/10 blur-2xl" />
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <div className="flex items-center gap-3">
          {bookMeta && (
            <div className="w-16 h-16 rounded-2xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center shadow-elevated">
              <img src={bookMeta.logo} alt={book} className="w-14 h-14 object-contain" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-primary-foreground truncate">{book}</h1>
            <p className="text-[11px] text-primary-foreground/80">Class 10 · SSC · {chapters.length} অধ্যায়</p>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-primary-foreground/20 rounded-full overflow-hidden">
                <div className="h-full bg-primary-foreground rounded-full" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-[10px] font-bold text-primary-foreground">{progress}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Resource Hub — premium */}
      <div className="px-4 -mt-8 mb-3">
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => openMode("hub" as Mode)}
          className="w-full rounded-2xl p-4 bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 text-white shadow-elevated flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
            <Rocket className="w-5 h-5" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-[13px] font-bold flex items-center gap-1.5">All-in-One Chapter Hub <Award className="w-3.5 h-3.5" /></p>
            <p className="text-[10px] opacity-85">Basic · AI · Diagram · MCQ · CQ · Mock — এক জায়গায়</p>
          </div>
          <ChevronRight className="w-4 h-4" />
        </motion.button>
      </div>

      {/* Options grid */}
      <div className="px-4 pb-4">
        <div className="grid grid-cols-3 gap-2.5">
          {OPTIONS.map((o, i) => {
            const Icon = o.icon;
            return (
              <motion.button key={o.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                whileTap={{ scale: 0.95 }}
                onClick={() => openMode(o.id)}
                className={`aspect-square rounded-2xl p-2 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br ${o.color} text-white shadow-card active:shadow-inner`}>
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[9.5px] font-bold text-center leading-tight px-0.5">{o.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Filter drawer */}
      {selected && (
        <motion.div initial={{ y: 300, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="fixed inset-x-0 bottom-16 z-50 max-w-md mx-auto bg-card rounded-t-3xl border-t border-border shadow-elevated p-4 max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-foreground">{OPTIONS.find(o => o.id === selected)?.label || "Filter"}</h3>
            <button onClick={() => setSelected(null)} className="text-xs text-muted-foreground">✕</button>
          </div>
          <div className="space-y-3">
            <Section title="অধ্যায়"><Chips options={chapters} value={chapter} onChange={setChapter} /></Section>
            <Section title="টপিক (ঐচ্ছিক)">
              <input value={topic} onChange={(e) => setTopic(e.target.value)}
                placeholder="যেমন: কোষ বিভাজন..."
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </Section>
            {QTYPES[selected] && (
              <>
                <Section title="সাল"><Chips options={YEARS} value={year} onChange={setYear} /></Section>
                <Section title="বোর্ড"><Chips options={BOARDS} value={board} onChange={setBoard} /></Section>
              </>
            )}
          </div>
          <motion.button whileTap={{ scale: 0.97 }} disabled={!chapter} onClick={handleGo}
            className="mt-4 w-full py-3.5 rounded-2xl gradient-primary text-primary-foreground font-bold text-sm shadow-elevated flex items-center justify-center gap-2 disabled:opacity-50">
            <Sparkles className="w-4 h-4" /> শুরু করো
          </motion.button>
        </motion.div>
      )}
    </AppLayout>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <p className="text-[11px] font-bold text-muted-foreground mb-1.5">{title}</p>
    {children}
  </div>
);

const Chips = ({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) => (
  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
    {options.map((o) => (
      <button key={o} onClick={() => onChange(value === o ? "" : o)}
        className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition ${
          value === o ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground hover:bg-muted/70"
        }`}>{o}</button>
    ))}
  </div>
);

export default BookOptionsPage;
