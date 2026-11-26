import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, ChevronRight } from "lucide-react";
import { boards } from "@/data/sscData";
import { BOOKS, CATEGORY_LABELS, type BookCategory } from "@/data/bookLogos";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";

const TABS: { id: "all" | BookCategory; label: string }[] = [
  { id: "all", label: "সব" },
  { id: "common", label: "সাধারণ" },
  { id: "science", label: "বিজ্ঞান" },
  { id: "arts", label: "মানবিক" },
  { id: "commerce", label: "ব্যবসায়" },
];

const QUESTION_TYPES = ["সব প্রশ্ন", "MCQ", "CQ", "SQ", "রিভিশন", "Basic"];

const QuestionsPage = () => {
  const navigate = useNavigate();
  const { requireAccess } = useTrial();
  const [selectedBoard, setSelectedBoard] = useState("");
  const [tab, setTab] = useState<"all" | BookCategory>("all");
  const [questionType, setQuestionType] = useState("সব প্রশ্ন");

  const handleSubjectClick = (name: string) => {
    if (!requireAccess()) return;
    const board = selectedBoard || "ঢাকা";
    const params = new URLSearchParams({ mode: "question-bank", board, subject: name, qtype: questionType });
    navigate(`/chat?${params.toString()}`);
  };

  const filtered = tab === "all" ? BOOKS : BOOKS.filter((b) => b.category === tab);

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-8 pb-5 rounded-b-2xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-primary-foreground">প্রশ্নব্যাংক</h1>
            <p className="text-[10px] text-primary-foreground/70">২৫টি বইয়ের সম্পূর্ণ সংগ্রহ</p>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-3 space-y-4 pb-6">
        {/* Board filter */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {boards.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBoard(b === selectedBoard ? "" : b)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                selectedBoard === b
                  ? "gradient-primary text-primary-foreground"
                  : "bg-card shadow-card text-foreground"
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto -mx-1 px-1 scrollbar-hide">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                tab === t.id
                  ? "bg-primary text-primary-foreground shadow-elevated"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-card rounded-2xl p-3 shadow-card border border-border">
          <p className="text-[11px] font-bold text-muted-foreground mb-2">SSC প্রশ্নের ধরন</p>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {QUESTION_TYPES.map((type) => (
              <button
                key={type}
                onClick={() => setQuestionType(type)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                  questionType === type ? "gradient-primary text-primary-foreground shadow-card" : "bg-muted text-foreground"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {tab !== "all" && (
          <p className="text-xs font-semibold text-muted-foreground px-1">
            {CATEGORY_LABELS[tab as BookCategory]} • {filtered.length}টি বই
          </p>
        )}

        {/* Books grid */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 gap-3"
        >
          {filtered.map((book, i) => (
            <motion.button
              key={book.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
              onClick={() => handleSubjectClick(book.name)}
              className="rainbow-border rounded-2xl p-3 flex flex-col items-center text-center active:scale-[0.96] transition-transform"
            >
              <div className="w-20 h-20 flex items-center justify-center mb-2">
                <img
                  src={book.logo}
                  alt={book.name}
                  loading="lazy"
                  width={80}
                  height={80}
                  className="w-full h-full object-contain drop-shadow-md"
                />
              </div>
              <p className="text-[11px] font-semibold text-foreground leading-tight line-clamp-2">
                {book.name}
              </p>
              <p className="text-[9px] text-muted-foreground mt-0.5">
                {selectedBoard || "সব বোর্ড"} • {questionType}
              </p>
            </motion.button>
          ))}
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default QuestionsPage;
