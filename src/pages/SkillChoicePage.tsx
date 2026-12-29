import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Award, BookOpen, CheckSquare, ChevronRight, Clapperboard, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useTrial } from "@/contexts/TrialContext";
import { SKILL_PRIMARY_ACTIONS, skillPath, type SkillAction } from "@/data/skillRegistry";
import { getMasterSkillCertificatePath } from "@/data/masterSkills";
import { useSkillById } from "@/hooks/useSkillCatalog";

const SkillChoicePage = () => {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const { requireAccess, trialLoading } = useTrial();
  const { skill, loading } = useSkillById(skillId);
  const isVibeCoding = Boolean(skill && /vibe coding/i.test(skill.name));
  const isProgrammingSelfStudy = Boolean(skill && ["programming", "programming-languages"].includes(skill.id));
  const certificatePath = skill ? getMasterSkillCertificatePath(skill.id) : null;
  const actionIcons: Record<SkillAction, LucideIcon> = {
    learn: BookOpen,
    "practice-ai": Sparkles,
    practice: CheckSquare,
    create: skill?.id === "video-editing" ? Clapperboard : Wrench,
  };
  const actions = isVibeCoding
    ? [SKILL_PRIMARY_ACTIONS[0], SKILL_PRIMARY_ACTIONS[3], SKILL_PRIMARY_ACTIONS[1], SKILL_PRIMARY_ACTIONS[2]]
    : SKILL_PRIMARY_ACTIONS;

  const open = (action: SkillAction) => {
    if (!skill || trialLoading || !requireAccess()) return;
    if (action === "learn" && ["programming", "programming-languages"].includes(skill.id)) {
      navigate("/coding-master");
      return;
    }
    navigate(skillPath(skill, action));
  };

  return (
    <AppLayout>
      <header className="gradient-hero rounded-b-2xl px-5 pb-8 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="mb-3 h-8 gap-1 px-2 text-primary-foreground/90">
          <ArrowLeft className="h-4 w-4" /> ফিরে যাও
        </Button>
        {skill ? (
          <>
            <p className="text-[11px] text-primary-foreground/80">{skill.category}</p>
            <h1 className="mt-1 flex items-center gap-2 text-xl font-bold text-primary-foreground">
              <span aria-hidden="true">{skill.icon}</span>{skill.name}
            </h1>
            <p className="mt-2 max-w-prose text-xs leading-relaxed text-primary-foreground/85">{skill.introduction}</p>
          </>
        ) : loading ? (
          <h1 className="text-lg font-bold text-primary-foreground">Skill লোড হচ্ছে…</h1>
        ) : (
          <h1 className="text-lg font-bold text-primary-foreground">দক্ষতাটি পাওয়া যায়নি</h1>
        )}
      </header>

      <main className="space-y-3 px-5 pb-24 pt-5">
        {skill ? actions.map((action) => {
          const Icon = actionIcons[action.key];
          const label = isProgrammingSelfStudy && action.key === "learn" ? "নিজে শিখো"
            : isVibeCoding && action.key === "learn" ? "Learn"
            : isVibeCoding && action.key === "create" ? "Create Yourself"
              : action.label;
          return (
            <Button
              key={action.key}
              type="button"
              variant="outline"
              disabled={trialLoading}
              onClick={() => open(action.key)}
              className="h-auto w-full justify-start gap-4 rounded-lg border-border bg-card p-4 text-left shadow-card whitespace-normal"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground">{label}</span>
                <span className="mt-1 block text-[11px] font-normal leading-relaxed text-muted-foreground">{isProgrammingSelfStudy && action.key === "learn" ? "AI ছাড়া ১০টি ধাপে Programming Languages, Frontend, Backend, Database ও REST API নিজে শেখো" : action.description}</span>
                <span className="mt-2 block text-[10px] font-medium text-primary">{action.key === "learn" ? (isProgrammingSelfStudy ? "১০টি ধাপ · AI ছাড়া শেখা" : `${skill.lessons.length}টি পাঠ · ${skill.id === "vibe-coding" ? "১০টি স্তর" : "৩টি স্তর"}`) : action.key === "create" ? (skill.id === "video-editing" ? "Video Studio" : skill.id === "vibe-coding" ? "AI project builder" : skill.workspaceLabel) : action.key === "practice-ai" ? "Challenge ও feedback" : "নিজস্ব history ও file"}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          );
        }) : loading ? (
          <p role="status" className="border-y border-border py-8 text-center text-xs text-muted-foreground">Skill লোড হচ্ছে…</p>
        ) : (
          <Button type="button" onClick={() => navigate("/skills-hub")}>Skill তালিকায় ফিরে যাও</Button>
        )}
        {skill && certificatePath && (
          <Button type="button" variant="outline" disabled={trialLoading} onClick={() => navigate(certificatePath)} className="h-auto w-full justify-start gap-4 whitespace-normal rounded-lg border-primary/30 bg-primary/5 p-4 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><Award className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-foreground">Skill Certificate Exam</span><span className="mt-1 block text-[11px] leading-relaxed text-muted-foreground">এই Skill-এর নির্দিষ্ট পরীক্ষাটি খোলো</span></span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Button>
        )}
      </main>
    </AppLayout>
  );
};

export default SkillChoicePage;