import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, LayoutGrid, Search, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { useTrial } from "@/contexts/TrialContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { skillPath } from "@/data/skillRegistry";
import { getMasterSkillProgress, resolveMasterSkills } from "@/data/masterSkills";
import { useSkillCatalog } from "@/hooks/useSkillCatalog";
import { supabase } from "@/integrations/supabase/client";
import appLogo from "@/assets/app-logo.png";

type CatalogueMode = "master" | "all";

const SkillsHubPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { requireAccess, trialLoading } = useTrial();
  const { user } = useAuth();
  const { skills, loading } = useSkillCatalog();
  const [q, setQ] = useState("");
  const [categoryKey, setCategoryKey] = useState("all");
  const [catalogueMode, setCatalogueMode] = useState<CatalogueMode>("master");
  const masterSkills = useMemo(() => resolveMasterSkills(skills), [skills]);
  const masterSkillIds = useMemo(() => masterSkills.map((entry) => entry.skill.id), [masterSkills]);
  const progressQuery = useQuery({
    queryKey: ["master-skill-progress", user?.id, masterSkillIds],
    enabled: Boolean(user) && masterSkillIds.length > 0,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("skill_progress")
        .select("skill_id,completed_lesson_ids,last_lesson_id")
        .eq("user_id", user.id)
        .in("skill_id", masterSkillIds);
      if (error) throw error;
      return data ?? [];
    },
  });
  const progressBySkill = useMemo(() => new Map((progressQuery.data ?? []).map((row) => [row.skill_id, row])), [progressQuery.data]);
  const requestedSkill = searchParams.get("skill");

  useEffect(() => {
    if (!requestedSkill || loading || trialLoading) return;
    const requested = requestedSkill.trim().toLowerCase();
    const masterMatch = masterSkills.find((entry) => entry.skill.id === requested || entry.title.toLowerCase() === requested);
    const skill = masterMatch?.skill ?? skills.find((item) => item.id === requested || item.name.toLowerCase() === requested);
    if (skill && requireAccess()) navigate(skillPath(skill), { replace: true });
  }, [loading, masterSkills, navigate, requireAccess, requestedSkill, skills, trialLoading]);

  const categories = useMemo(() => {
    if (catalogueMode === "master") {
      return [...new Set(masterSkills.map((entry) => entry.category))].map((category) => ({ key: category, label: category }));
    }
    const seen = new Set<string>();
    return skills.filter((skill) => {
      if (seen.has(skill.categoryKey)) return false;
      seen.add(skill.categoryKey);
      return true;
    }).map(({ categoryKey: key, category }) => ({ key, label: category }));
  }, [catalogueMode, masterSkills, skills]);

  const term = q.trim().toLowerCase();
  const filteredMaster = useMemo(() => masterSkills.filter((entry) =>
    (categoryKey === "all" || entry.category === categoryKey)
    && (!term || `${entry.title} ${entry.category} ${entry.skill.name} ${entry.skill.workspaceLabel}`.toLowerCase().includes(term)),
  ), [categoryKey, masterSkills, term]);

  const filteredAll = useMemo(() => skills.filter((skill) =>
    (categoryKey === "all" || skill.categoryKey === categoryKey)
    && (!term || `${skill.name} ${skill.category} ${skill.workspaceLabel}`.toLowerCase().includes(term)),
  ), [categoryKey, skills, term]);

  const groupedAll = useMemo(() => {
    const groups = new Map<string, { title: string; icon: string; skills: typeof filteredAll }>();
    filteredAll.forEach((skill) => {
      const current = groups.get(skill.categoryKey) ?? { title: skill.category, icon: skill.icon, skills: [] };
      current.skills.push(skill);
      groups.set(skill.categoryKey, current);
    });
    return [...groups.entries()].sort(([a], [b]) => Number(b === "prompt_programs") - Number(a === "prompt_programs"));
  }, [filteredAll]);

  const groupedMaster = useMemo(() => {
    const groups = new Map<string, typeof filteredMaster>();
    filteredMaster.forEach((entry) => {
      const current = groups.get(entry.category) ?? [];
      current.push(entry);
      groups.set(entry.category, current);
    });
    return [...groups.entries()];
  }, [filteredMaster]);

  const open = (skillId: string, continueLearning = false) => {
    if (trialLoading || !requireAccess()) return;
    const skill = skills.find((item) => item.id === skillId);
    if (skill) navigate(skillPath(skill, continueLearning ? "learn" : undefined));
  };

  const switchCatalogue = (mode: CatalogueMode) => {
    setCatalogueMode(mode);
    setCategoryKey("all");
  };

  return (
    <AppLayout wide>
      <header className="gradient-hero rounded-b-lg px-4 pb-8 pt-5 sm:px-7 sm:pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="mb-4 h-auto gap-1 px-0 text-xs text-primary-foreground/90">
          <ArrowLeft className="h-4 w-4" /> ফিরে যাও
        </Button>
        <div className="flex items-center gap-3">
          <img src={appLogo} alt="SSC Master AI" className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-primary-foreground/30" />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-primary-foreground/75">SSC MASTER AI · SKILL CENTER</p>
            <h1 className="mt-0.5 text-xl font-bold text-primary-foreground">Master Skills</h1>
            <p className="mt-1 text-[11px] text-primary-foreground/85">{masterSkills.length}টি নির্বাচিত দক্ষতা · {categories.length}টি বিভাগ</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl space-y-5 px-4 pb-28 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Skill তালিকা বেছে নাও">
          <Button type="button" size="sm" variant={catalogueMode === "master" ? "default" : "outline"} aria-pressed={catalogueMode === "master"} onClick={() => switchCatalogue("master")} className="gap-2">
            <Sparkles className="h-4 w-4" /> Master Skills <span className="tabular-nums">{masterSkills.length}</span>
          </Button>
          <Button type="button" size="sm" variant={catalogueMode === "all" ? "default" : "outline"} aria-pressed={catalogueMode === "all"} onClick={() => switchCatalogue("all")} className="gap-2">
            <LayoutGrid className="h-4 w-4" /> সব Skill <span className="tabular-nums">{skills.length}</span>
          </Button>
        </div>

        <label className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 shadow-card">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input aria-label="Skill খুঁজো" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Skill বা Workspace খুঁজো…" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
        </label>

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Skill বিভাগ">
          <Button type="button" size="sm" variant={categoryKey === "all" ? "default" : "outline"} aria-pressed={categoryKey === "all"} onClick={() => setCategoryKey("all")} className="shrink-0">সব বিভাগ</Button>
          {categories.map((category) => (
            <Button key={category.key} type="button" size="sm" variant={categoryKey === category.key ? "default" : "outline"} aria-pressed={categoryKey === category.key} onClick={() => setCategoryKey(category.key)} className="shrink-0">
              {category.label.replace(" Skills", "")}
            </Button>
          ))}
        </div>

        {loading && <p role="status" className="border-y border-border py-3 text-center text-xs text-muted-foreground">Skill তালিকা আপডেট হচ্ছে…</p>}

        {catalogueMode === "master" ? (
          <div className="space-y-7">
            {groupedMaster.map(([category, entries]) => (
              <section key={category} className="space-y-3">
                <h2 className="border-b border-border pb-2 text-sm font-bold text-foreground">{category}<span className="ml-2 text-xs font-normal text-muted-foreground">{entries.length}</span></h2>
                <div className="master-skill-grid">
                  {entries.map((entry) => {
                    const saved = progressBySkill.get(entry.skill.id);
                    const metrics = getMasterSkillProgress(entry.skill.lessons.map((lesson) => lesson.id), saved?.completed_lesson_ids);
                    const canContinue = Boolean(saved?.last_lesson_id && entry.skill.lessons.some((lesson) => lesson.id === saved.last_lesson_id));
                    const showProgress = Boolean(user && !progressQuery.isLoading && !progressQuery.isError);
                    return <Button key={entry.skill.id} type="button" variant="outline" disabled={trialLoading} onClick={() => open(entry.skill.id, canContinue)} aria-label={`${entry.title} — ${entry.skill.workspaceLabel}`} className="master-skill-card h-full min-h-36 min-w-0 justify-start gap-3 whitespace-normal rounded-lg border-border bg-card px-3 py-4 text-left shadow-card">
                      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-2xl">{entry.icon}</span>
                      <span className="min-w-0 flex-1 self-stretch">
                        <span className="block text-[11px] font-bold leading-snug text-foreground">{entry.title}</span>
                        <span className="mt-2 block break-words text-[9px] leading-relaxed text-muted-foreground">{entry.skill.workspaceLabel}</span>
                        <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-semibold text-primary">{canContinue ? "চালিয়ে যাও" : `${metrics.total}টি পাঠ`} <ChevronRight className="h-3 w-3" /></span>
                        {showProgress && <><span className="mt-1 block text-[9px] text-muted-foreground">{metrics.completed}/{metrics.total} পাঠ · {metrics.percentage}%</span><Progress value={metrics.percentage} className="mt-1 h-1" /></>}
                      </span>
                    </Button>;
                  })}
                </div>
              </section>
            ))}
            {!filteredMaster.length && <p className="py-10 text-center text-sm text-muted-foreground">প্রকাশিত Master Skill তালিকায় মিল পাওয়া যায়নি।</p>}
          </div>
        ) : (
          <div className="space-y-7">
            {groupedAll.map(([key, group]) => (
              <section key={key} className="space-y-3">
                <h2 className="border-b border-border pb-2 text-sm font-bold text-foreground">{group.icon} {group.title}</h2>
                <div className="master-skill-grid">
                  {group.skills.map((skill) => (
                    <Button key={skill.id} type="button" variant="outline" disabled={trialLoading} onClick={() => open(skill.id)} aria-label={`${skill.name} — শিখো অথবা নিজে বানাও`} className="master-skill-card h-full min-h-24 min-w-0 justify-between gap-2 whitespace-normal rounded-lg border-border bg-card px-3 py-3 text-left shadow-card">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold leading-tight text-foreground">{skill.name}</span>
                        <span className="mt-1 block break-words text-[9px] leading-relaxed text-muted-foreground">{skill.workspaceLabel}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Button>
                  ))}
                </div>
              </section>
            ))}
            {!filteredAll.length && <p className="py-10 text-center text-sm text-muted-foreground">কিছু পাওয়া যায়নি — অন্য শব্দে সার্চ করো।</p>}
          </div>
        )}

      </main>
    </AppLayout>
  );
};

export default SkillsHubPage;