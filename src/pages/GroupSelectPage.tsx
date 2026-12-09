import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import AppLayout from "@/components/AppLayout";

const GROUPS = [
  { id: "science", label: "বিজ্ঞান", en: "Science", emoji: "🔬", color: "from-blue-500 to-cyan-500" },
  { id: "arts", label: "মানবিক", en: "Arts", emoji: "🎭", color: "from-pink-500 to-rose-500" },
  { id: "commerce", label: "ব্যবসায় শিক্ষা", en: "Commerce", emoji: "💼", color: "from-amber-500 to-orange-500" },
  { id: "common", label: "সাধারণ (সবার)", en: "Common", emoji: "📘", color: "from-emerald-500 to-teal-500" },
];

const TITLES: Record<string, { title: string; sub: string }> = {
  marked: { title: "📖 SSC দাগানো বই", sub: "গ্রুপ সিলেক্ট করো — তোমার গ্রুপ অনুযায়ী দাগানো বই দেখাবে" },
  "test-paper": { title: "📝 Test Paper", sub: "গ্রুপ → বই → বিষয় → টপিক → সাল → বোর্ড / স্কুল-কলেজ" },
  default: { title: "📚 গ্রুপ সিলেক্ট", sub: "তোমার গ্রুপ বেছে নাও" },
};

const GroupSelectPage = () => {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get("next") || "default";
  const meta = TITLES[next] || TITLES.default;

  if (next === "test-paper") return <Navigate to="/test-paper" replace />;

  const go = (g: string) => navigate(`/all-books?group=${g}&flow=${next}`);

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-7 pb-12 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-primary-foreground/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-primary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">{meta.title}</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">{meta.sub}</p>
      </div>

      <div className="px-5 -mt-6 pb-6 space-y-3">
        {GROUPS.map((g, i) => (
          <motion.button
            key={g.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => go(g.id)}
            className={`w-full rainbow-border rounded-2xl p-4 flex items-center gap-4 active:scale-[0.98] transition-all`}
          >
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${g.color} flex items-center justify-center text-3xl shadow-elevated`}>
              {g.emoji}
            </div>
            <div className="flex-1 text-left">
              <p className="text-base font-bold text-foreground">{g.label}</p>
              <p className="text-[11px] text-muted-foreground">{g.en} group</p>
            </div>
            <span className="text-primary text-2xl">→</span>
          </motion.button>
        ))}
      </div>
    </AppLayout>
  );
};

export default GroupSelectPage;
