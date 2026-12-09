import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, FolderOpen, Loader2, Trophy } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSkillCatalog } from "@/hooks/useSkillCatalog";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { isSkillCoursePassed } from "@/lib/skillWorkspace";
import { countCurrentlyValidCertificates } from "@/lib/certificateProgress";

type Project = Pick<Database["public"]["Tables"]["skill_projects"]["Row"], "id" | "skill_id" | "title" | "workspace_type" | "updated_at">;
type Progress = Pick<Database["public"]["Tables"]["skill_progress"]["Row"], "skill_id" | "completed_lesson_ids" | "quiz_scores" | "learning_seconds" | "updated_at">;
type XpEvent = Pick<Database["public"]["Tables"]["student_xp_events"]["Row"], "id" | "source_type" | "category" | "points" | "created_at">;
type Practice = Pick<Database["public"]["Tables"]["skill_practice_attempts"]["Row"], "id" | "skill_id" | "task_text" | "practice_mode" | "ai_score" | "status" | "updated_at">;

const PROFILE_TABS = [
  { key: "overview", label: "Overview", path: "/profile" },
  { key: "skills", label: "My Skills", path: "/profile/skills" },
  { key: "projects", label: "My Projects", path: "/profile/projects" },
  { key: "coins", label: "Master Coins", path: "/coins" },
  { key: "achievements", label: "Achievements", path: "/profile/achievements" },
  { key: "ranking", label: "Ranking", path: "/ranking" },
  { key: "activity", label: "Activity History", path: "/profile/activity" },
] as const;

const ProfileProgressPage = ({ initialSection }: { initialSection?: string }) => {
  const params = useParams();
  const section = params.section ?? initialSection ?? "projects";
  const navigate = useNavigate();
  const { user } = useAuth();
  const { skills } = useSkillCatalog();
  const [projects, setProjects] = useState<Project[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [xpEvents, setXpEvents] = useState<XpEvent[]>([]);
  const [practice, setPractice] = useState<Practice[]>([]);
  const [verifiedCertificateCount, setVerifiedCertificateCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setProjects([]); setProgress([]); setXpEvents([]); setPractice([]); setLoading(false);
      setVerifiedCertificateCount(null);
      return;
    }
    let active = true;
    setLoading(true);
    const fetches = Promise.all([
      supabase.from("skill_projects").select("id,skill_id,title,workspace_type,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(50),
      supabase.from("skill_progress").select("skill_id,completed_lesson_ids,quiz_scores,learning_seconds,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(100),
      supabase.from("student_xp_events").select("id,source_type,category,points,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
      supabase.from("skill_practice_attempts").select("id,skill_id,task_text,practice_mode,ai_score,status,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(30),
      supabase.from("student_certificates").select("status").eq("user_id", user.id),
    ]);
    void fetches.then(([projectResult, progressResult, xpResult, practiceResult, certificateResult]) => {
      if (!active) return;
      setProjects(projectResult.data ?? []);
      setProgress(progressResult.data ?? []);
      setXpEvents(xpResult.data ?? []);
      setPractice(practiceResult.data ?? []);
      if (certificateResult.error) setVerifiedCertificateCount(null);
      else {
        const validRows: Array<{ status: "valid" | "revoked" }> = [];
        for (const { status } of certificateResult.data ?? []) {
          if (status === "valid" || status === "revoked") validRows.push({ status });
        }
        setVerifiedCertificateCount(countCurrentlyValidCertificates(validRows));
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  const currentTab = section === "skills" || section === "projects" || section === "achievements" || section === "activity" ? section : "projects";
  const title = currentTab === "skills" ? "My Skills" : currentTab === "projects" ? "My Projects" : currentTab === "achievements" ? "Achievements" : "Activity History";
  const completedCourses = progress.filter((item) => {
    const skill = skills.find((entry) => entry.id === item.skill_id);
    return skill ? isSkillCoursePassed(skill.lessons.map((lesson) => lesson.id), item.completed_lesson_ids, item.quiz_scores) : false;
  }).length;
  const practiceScores = practice.filter((item) => item.practice_mode === "ai" && item.status === "submitted" && item.ai_score !== null).map((item) => item.ai_score ?? 0);
  const averagePractice = practiceScores.length ? Math.round(practiceScores.reduce((total, score) => total + score, 0) / practiceScores.length) : null;
  const learningHours = progress.reduce((total, item) => total + item.learning_seconds, 0) / 3600;

  return (
    <AppLayout>
      <header className="header-dark px-5 pb-6 pt-5">
        <div className="flex items-center gap-2"><Button type="button" size="icon" variant="ghost" aria-label="Profile-এ ফিরে যাও" onClick={() => navigate("/profile")} className="text-primary-foreground"><ArrowLeft className="h-4 w-4" /></Button><h1 className="text-lg font-bold text-primary-foreground">{title}</h1></div>
      </header>
      <main className="space-y-4 px-4 pb-24 pt-4">
        {user && <section className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Learning dashboard">
          {[{ label: "Skills started", value: progress.length }, { label: "Courses passed", value: completedCourses }, { label: "Active projects", value: projects.length }, { label: "AI Practice score", value: averagePractice === null ? "—" : `${averagePractice}%` }, { label: "Learning time", value: `${learningHours.toFixed(1)}h` }, { label: "Valid certificates", value: verifiedCertificateCount ?? "—" }].map((metric) => <article key={metric.label} className="border border-border bg-card px-3 py-3"><p className="text-[9px] text-muted-foreground">{metric.label}</p><p className="mt-1 text-base font-bold text-foreground">{metric.value}</p></article>)}
          <p className="col-span-full text-[9px] text-muted-foreground">Learning time is an in-app estimate; AI feedback scores are practice-only and do not affect Bangladesh ranking. Certificate totals use only the current server-verified status.</p>
        </section>}
        <nav className="flex gap-2 overflow-x-auto border-b border-border pb-3" aria-label="Profile sections">{PROFILE_TABS.map((tab) => <Button key={tab.key} type="button" size="sm" variant={tab.key === currentTab ? "secondary" : "outline"} className="shrink-0" onClick={() => navigate(tab.path)}>{tab.label}</Button>)}</nav>
        {!user && <p className="border-y border-border py-5 text-center text-xs text-muted-foreground">নিজের progress দেখতে sign in করো।</p>}
        {user && loading && <div role="status" className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
        {user && !loading && currentTab === "skills" && <section className="space-y-2">
          {progress.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো কোনো Skill-এর progress নেই।</p>}
          {progress.map((item) => {
            const skill = skills.find((entry) => entry.id === item.skill_id);
            const completed = item.completed_lesson_ids.length;
            return <Button key={item.skill_id} type="button" variant="ghost" onClick={() => navigate(`/skills/${encodeURIComponent(item.skill_id)}`)} className="h-auto w-full justify-start gap-3 border-b border-border px-1 py-3 text-left">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary/10 text-lg">{skill?.icon ?? <BookOpen className="h-4 w-4 text-primary" />}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-foreground">{skill?.name ?? item.skill_id}</span><span className="text-[9px] text-muted-foreground">{completed}টি পাঠ সম্পন্ন · {skill?.lessons.length ?? 0}টির মধ্যে</span></span>
              <span className="text-[9px] text-muted-foreground">{new Date(item.updated_at).toLocaleDateString("bn-BD")}</span>
            </Button>;
          })}
        </section>}
        {user && !loading && currentTab === "projects" && <section className="space-y-2">
          {projects.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো কোনো saved project নেই।</p>}
          {projects.map((item) => <Button key={item.id} type="button" variant="ghost" onClick={() => navigate(`/skills/${encodeURIComponent(item.skill_id)}/create`)} className="h-auto w-full justify-start gap-3 border-b border-border px-1 py-3 text-left">
            <FolderOpen className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-foreground">{item.title}</span><span className="text-[9px] text-muted-foreground">{skills.find((skill) => skill.id === item.skill_id)?.name ?? item.skill_id} · {item.workspace_type}</span></span><span className="text-[9px] text-muted-foreground">{new Date(item.updated_at).toLocaleDateString("bn-BD")}</span>
          </Button>)}
        </section>}
        {user && !loading && currentTab === "achievements" && <section className="space-y-2">
          <p className="border-y border-border py-3 text-[10px] text-muted-foreground">XP activity একা Education বা Skills certificate achievement নয়; শুধু server-verified completion গণনা হবে।</p>
          {xpEvents.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো XP event নেই।</p>}
          {xpEvents.map((event) => <article key={event.id} className="flex items-center gap-3 border-b border-border py-3"><Trophy className="h-4 w-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-foreground">{event.source_type.replace(/_/g, " ")}</p><p className="text-[9px] text-muted-foreground">{event.category} · {new Date(event.created_at).toLocaleDateString("bn-BD")}</p></div><span className="text-xs font-bold text-primary">{event.points > 0 ? "+" : ""}{event.points} XP</span></article>)}
        </section>}
        {user && !loading && currentTab === "activity" && <section className="space-y-2">
          {practice.length === 0 && <p className="border-y border-border py-4 text-xs text-muted-foreground">এখনো কোনো saved practice activity নেই।</p>}
          {practice.map((item) => <article key={item.id} className="flex items-start gap-3 border-b border-border py-3"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-semibold text-foreground">{item.task_text || "Practice draft"}</p><p className="mt-1 text-[9px] text-muted-foreground">{item.practice_mode === "ai" ? "AI Practice" : "Self Practice"} · {item.status === "draft" ? "Draft" : "Submitted"}{item.ai_score === null ? "" : ` · AI feedback ${item.ai_score}/100`}</p></div><span className="shrink-0 text-[9px] text-muted-foreground"><Clock3 className="mr-1 inline h-3 w-3" />{new Date(item.updated_at).toLocaleDateString("bn-BD")}</span></article>)}
        </section>}
      </main>
    </AppLayout>
  );
};

export default ProfileProgressPage;