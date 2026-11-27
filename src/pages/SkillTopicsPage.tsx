import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles, ChevronRight } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useTrial } from "@/contexts/TrialContext";
import { getSkillByName, skillPath } from "@/data/skillRegistry";
import { SKILL_TOPIC_SECTIONS } from "@/data/skillTopics";

const SkillTopicsPage = () => {
  const navigate = useNavigate();
  const { requireAccess } = useTrial();
  const [sp] = useSearchParams();
  const type = sp.get("type") || "graphics";
  const section = SKILL_TOPIC_SECTIONS[type] || SKILL_TOPIC_SECTIONS.graphics;
  const [query, setQuery] = useState("");

  const items = section.items.filter((it) =>
    it.title.toLowerCase().includes(query.toLowerCase()) ||
    (it.desc || "").toLowerCase().includes(query.toLowerCase())
  );

  const open = (title: string) => {
    const skill = getSkillByName(title);
    if (!skill || !requireAccess()) return;
    navigate(skillPath(skill));
  };

  return (
    <AppLayout>
      <div className={`bg-gradient-to-br ${section.headerClass} px-5 pt-7 pb-10 rounded-b-3xl`}>
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center mb-3">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>
        <h1 className="text-lg font-bold text-white">{section.title}</h1>
        <p className="text-[11px] text-white/85 mt-1">
          যেকোনো অপশনে ক্লিক করো — AI Teacher A–Z সব শিখিয়ে দিবে 💡
        </p>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="🔍 খোঁজো..."
          className="mt-3 w-full bg-card rounded-xl px-3 py-2 text-sm outline-none text-foreground"
        />
      </div>

      <div className="px-4 -mt-3 pb-6">
        <div className="grid grid-cols-3 gap-2.5">
          {items.map((it, i) => (
            <motion.button
              key={it.title + i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.015, 0.3) }}
              onClick={() => open(it.title)}
              className="bg-card rounded-2xl p-2.5 shadow-card flex flex-col items-center text-center gap-1.5 active:scale-[0.96] transition-all border border-border/40 hover:border-primary/40"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center text-2xl">
                {it.icon}
              </div>
              <p className="text-[10.5px] font-bold text-foreground leading-tight line-clamp-2">{it.title}</p>
            </motion.button>
          ))}
        </div>

        <Button
          type="button"
          onClick={() => { if (requireAccess()) navigate(`/chat?q=${encodeURIComponent(`${section.title} সম্পর্কে A থেকে Z সব কিছু একসাথে বিস্তারিত শেখাও।`)}`); }}
          className="mt-4 w-full gradient-primary text-primary-foreground rounded-2xl py-3.5 text-sm font-bold shadow-elevated flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Sparkles className="w-4 h-4" />
          সব একসাথে AI থেকে শিখো
        </Button>

        <p className="mt-4 text-center text-[10px] text-muted-foreground">
          🚀 Skill → Practice → Portfolio → Profile → Gig → Client → Payment → Career
        </p>
      </div>
    </AppLayout>
  );
};

export default SkillTopicsPage;
