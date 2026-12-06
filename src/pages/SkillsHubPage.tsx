import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Search, ChevronRight } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";
import { Button } from "@/components/ui/button";
import { skillPath } from "@/data/skillRegistry";
import { useSkillCatalog } from "@/hooks/useSkillCatalog";

const SkillsHubPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { requireAccess, trialLoading } = useTrial();
  const { skills, loading } = useSkillCatalog();
  const [q, setQ] = useState("");
  const [categoryKey, setCategoryKey] = useState("all");

  const categories = useMemo(() => {
    const seen = new Set<string>();
    return skills.filter((skill) => {
      if (seen.has(skill.categoryKey)) return false;
      seen.add(skill.categoryKey);
      return true;
    }).map(({ categoryKey: key, category, icon }) => ({ key, category, icon }));
  }, [skills]);

  useEffect(() => {
    const requestedSkill = searchParams.get("skill");
    if (!requestedSkill) return;
    const skill = skills.find((item) => item.id === requestedSkill.toLowerCase() || item.name.toLowerCase() === requestedSkill.trim().toLowerCase());
    if (skill && requireAccess()) navigate(skillPath(skill), { replace: true });
  }, [navigate, requireAccess, searchParams, skills]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return skills.filter((skill) => categoryKey === "all" || skill.categoryKey === categoryKey)
      .filter((skill) => !term || `${skill.name} ${skill.category} ${skill.workspaceLabel}`.toLowerCase().includes(term));
  }, [q, categoryKey, skills]);

  const grouped = useMemo(() => {
    const groups = new Map<string, { title: string; icon: string; skills: typeof filtered }>();
    filtered.forEach((skill) => {
      const current = groups.get(skill.categoryKey) ?? { title: skill.category, icon: skill.icon, skills: [] };
      current.skills.push(skill);
      groups.set(skill.categoryKey, current);
    });
    return [...groups.entries()].sort(([a], [b]) => Number(b === "prompt_programs") - Number(a === "prompt_programs"));
  }, [filtered]);

  const open = (skillId: string) => {
    if (trialLoading || !requireAccess()) return;
    const skill = skills.find((item) => item.id === skillId);
    if (skill) navigate(skillPath(skill));
  };

  return (
    <AppLayout>
      <div className="gradient-hero px-5 pt-6 pb-8 rounded-b-3xl">
        <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="h-auto px-0 flex items-center gap-1 text-primary-foreground/90 text-xs mb-3">
          <ArrowLeft className="w-4 h-4" /> ফিরে যাও
        </Button>
        <h1 className="text-lg font-bold text-primary-foreground">🚀 Future Skills Hub</h1>
        <p className="text-[11px] text-primary-foreground/85 mt-1">{skills.length}টি দক্ষতা</p>
      </div>

      <div className="px-5 -mt-4 space-y-4 pb-6">
        <div className="flex items-center gap-2 bg-card rounded-xl px-3 py-2.5 shadow-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="স্কিল সার্চ করো..."
            className="flex-1 bg-transparent text-sm outline-none text-foreground" />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <Button type="button" size="sm" variant={categoryKey === "all" ? "default" : "outline"} onClick={() => setCategoryKey("all")} className="shrink-0 rounded-full">সব</Button>
          {categories.map((category) => (
            <Button key={category.key} type="button" size="sm" variant={categoryKey === category.key ? "default" : "outline"} onClick={() => setCategoryKey(category.key)} className="shrink-0 rounded-full">
              {category.icon} {category.category.replace(" Skills", "")}
            </Button>
          ))}
        </div>

        {loading && <p role="status" className="py-3 text-center text-xs text-muted-foreground">Skill তালিকা আপডেট হচ্ছে…</p>}
        {grouped.map(([key, group], i) => (
          <motion.section key={key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.015, 0.24) }}
            className="rainbow-border rounded-2xl p-4">
            <h3 className="text-sm font-bold text-foreground mb-2">{group.icon} {group.title}</h3>
            <div className="grid grid-cols-2 gap-1.5">
                {group.skills.map((skill) => (
                <Button key={skill.id} type="button" variant="outline" disabled={trialLoading} onClick={() => open(skill.id)}
                  aria-label={`${skill.name} — শিখো অথবা নিজে বানাও`}
                  className="h-auto min-h-16 justify-between gap-2 whitespace-normal rounded-lg px-2.5 py-2 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold leading-tight text-foreground">{skill.name}</span>
                    <span className="mt-1 block text-[9px] text-muted-foreground">{skill.workspaceLabel}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Button>
              ))}
            </div>
          </motion.section>
        ))}

        {filtered.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-8">কিছু পাওয়া যায়নি — অন্য শব্দে সার্চ করো।</p>
        )}
      </div>
    </AppLayout>
  );
};

export default SkillsHubPage;
