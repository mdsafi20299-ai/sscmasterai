import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Search, ChevronRight, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";
import { SKILL_CATEGORIES, ADVANCED_5, skillPrompt } from "@/data/futureSkills";

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

const SkillsHubPage = () => {
  const navigate = useNavigate();
  const { requireAccess } = useTrial();
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("Beginner");
  const [cat, setCat] = useState<string>("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SKILL_CATEGORIES.filter((c) => cat === "all" || c.key === cat)
      .map((c) => ({ ...c, items: c.items.filter((i) => !term || i.toLowerCase().includes(term) || c.title.toLowerCase().includes(term)) }))
      .filter((c) => c.items.length > 0);
  }, [q, cat]);

  const open = (skill: string) => {
    if (!requireAccess()) return;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(skillPrompt(skill, level))}`);
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> ফিরে যাও
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">🚀 Future Skills Hub</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">২০২৬–২০৩৫ সালের জন্য ৮০+ দক্ষতা — যেটায় চাপবে, AI সেটাই শেখাবে</p>
      </div>

      <div className="px-5 -mt-4 space-y-4 pb-6">
        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="স্কিল সার্চ করো..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground" />
        </div>

        <div className="flex gap-2">
          {LEVELS.map((l) => (
            <button key={l} onClick={() => setLevel(l)}
              className={`flex-1 text-[11px] font-bold py-2 rounded-xl border ${level === l ? "gradient-primary text-primary-foreground border-transparent" : "bg-card text-foreground border-border"}`}>
              {l}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <button onClick={() => setCat("all")}
            className={`shrink-0 text-[11px] px-3 py-1.5 rounded-full border ${cat === "all" ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border"}`}>সব</button>
          {SKILL_CATEGORIES.map((c) => (
            <button key={c.key} onClick={() => setCat(c.key)}
              className={`shrink-0 text-[11px] px-3 py-1.5 rounded-full border ${cat === c.key ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border"}`}>
              {c.emoji} {c.title.replace(" Skills", "")}
            </button>
          ))}
        </div>

        <div className="rainbow-border rounded-2xl p-4">
          <p className="text-xs font-bold text-foreground mb-2">🔥 ৫টি ফিচার যা আলাদা করবে</p>
          <div className="grid grid-cols-1 gap-1.5">
            {ADVANCED_5.map((a) => (
              <button key={a.title} onClick={() => open(a.title)}
                className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-xl bg-muted/50 hover:bg-muted">
                <span className="text-lg">{a.emoji}</span>
                <span className="flex-1">
                  <span className="block text-[12px] font-bold text-foreground">{a.title}</span>
                  <span className="block text-[10px] text-muted-foreground leading-tight">{a.desc}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {filtered.map((c, i) => (
          <motion.div key={c.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
            className="rainbow-border rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-2">{c.emoji} {c.title}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {c.items.map((it) => (
                <button key={it} onClick={() => open(it)}
                  className="flex items-center justify-between text-left px-2.5 py-2 rounded-xl bg-muted/50 hover:bg-muted">
                  <span className="text-[11px] text-foreground">{it}</span>
                  <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-8">কিছু পাওয়া যায়নি — অন্য শব্দে সার্চ করো।</p>
        )}
      </div>
    </AppLayout>
  );
};

export default SkillsHubPage;
