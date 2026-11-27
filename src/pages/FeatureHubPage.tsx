import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Search, ChevronRight } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";
import { FEATURE_GROUPS, featurePrompt } from "@/data/futureSkills";
import { getSkillByName, skillPath } from "@/data/skillRegistry";

/** Feature name → existing in-app route (others open an AI-powered session). */
const ROUTES: Record<string, string> = {
  "AI Personal Tutor": "/chat?mode=ask",
  "AI Voice Assistant": "/chat?mode=ask&action=voice",
  "AI Camera Learning": "/chat?mode=ask&action=scan",
  "AI Homework Solver": "/chat?mode=ask",
  "AI Coding Assistant": "/coder",
  "AI Career Coach": "/skills-hub",
  "AI Skill Coach": "/skills-hub",
  "Freelancing Hub": "/skill?type=freelancing",
  "Learning Analytics": "/profile/performance",
  "Productivity Dashboard": "/profile/performance",
  "Weak Topic Detection": "/tracker",
  "Smart Revision Engine": "/tracker",
  "Secure Notes": "/notes",
  "Digital Portfolio": "/notes",
  "Unlimited AI Chat": "/subscription",
  "AI Premium Tutor": "/subscription",
};

const FeatureHubPage = () => {
  const navigate = useNavigate();
  const { requireAccess } = useTrial();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("all");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return FEATURE_GROUPS.filter((g) => group === "all" || g.key === group)
      .map((g) => ({ ...g, items: g.items.filter((i) => !term || i.toLowerCase().includes(term)) }))
      .filter((g) => g.items.length > 0);
  }, [q, group]);

  const open = (name: string) => {
    const skill = getSkillByName(name);
    if (skill) {
      if (!requireAccess()) return;
      navigate(skillPath(skill));
      return;
    }
    const route = ROUTES[name];
    if (route) { navigate(route); return; }
    if (!requireAccess()) return;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(featurePrompt(name))}`);
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> ফিরে যাও
        </button>
        <h1 className="text-lg font-bold text-primary-foreground">🌐 Feature Universe</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">AI Core থেকে Future Tech — ১০০+ ফিচার এক জায়গায়</p>
      </div>

      <div className="px-5 -mt-4 space-y-4 pb-6">
        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ফিচার খুঁজো..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground" />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <button onClick={() => setGroup("all")}
            className={`shrink-0 text-[11px] px-3 py-1.5 rounded-full border ${group === "all" ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border"}`}>সব</button>
          {FEATURE_GROUPS.map((g) => (
            <button key={g.key} onClick={() => setGroup(g.key)}
              className={`shrink-0 text-[11px] px-3 py-1.5 rounded-full border ${group === g.key ? "gradient-primary text-primary-foreground border-transparent" : "bg-card border-border"}`}>
              {g.emoji} {g.title}
            </button>
          ))}
        </div>

        {filtered.map((g, i) => (
          <motion.div key={g.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
            className="rainbow-border rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-2">{g.emoji} {g.title}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {g.items.map((it) => (
                <button key={it} onClick={() => open(it)}
                  className="flex items-center justify-between text-left px-2.5 py-2 rounded-xl bg-muted/50 hover:bg-muted">
                  <span className="text-[11px] text-foreground">{it}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-8">কিছু পাওয়া যায়নি।</p>
        )}
      </div>
    </AppLayout>
  );
};

export default FeatureHubPage;
