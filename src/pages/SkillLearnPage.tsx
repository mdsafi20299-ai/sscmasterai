import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, Check, ChevronRight, Clock3, Coins, ExternalLink, History, Loader2, LockKeyhole, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useTrial } from "@/contexts/TrialContext";
import { getSkillResumeTarget, type SkillLevel, type SkillLesson, skillPath } from "@/data/skillRegistry";
import { useSkillById } from "@/hooks/useSkillCatalog";
import { emptySkillProgress, loadSkillProgress, saveSkillProgress, type SkillProgressState } from "@/lib/skillWorkspace";
import { supabase } from "@/integrations/supabase/client";

const LEVELS: Array<{ key: SkillLevel; label: string }> = [
  { key: "beginner", label: "শুরু" },
  { key: "intermediate", label: "মাঝারি" },
  { key: "advanced", label: "উন্নত" },
];

const SkillLearnPage = () => {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { requireAccess, trialLoading } = useTrial();
  const { skill, loading: catalogLoading } = useSkillById(skillId);
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [vibeLevelIndex, setVibeLevelIndex] = useState(0);
  const [activeLessonId, setActiveLessonId] = useState("");
  const [progress, setProgress] = useState<SkillProgressState>(emptySkillProgress);
  const progressRef = useRef(progress);
  const [loading, setLoading] = useState(true);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rewardEnabled, setRewardEnabled] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  useEffect(() => {
    if (catalogLoading || trialLoading) return;
    if (!skill) {
      navigate("/skills-hub", { replace: true });
      return;
    }
    if (!requireAccess()) {
      navigate("/skills-hub", { replace: true });
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLevel("beginner");
      setVibeLevelIndex(0);
      setActiveLessonId("");
      if (!user) {
        const empty = emptySkillProgress();
        progressRef.current = empty;
        setProgress(empty);
        setLoading(false);
        return;
      }
      try {
        const saved = await loadSkillProgress(user.id, skill.id);
        if (cancelled) return;
        progressRef.current = saved;
        setProgress(saved);
        const resumeTarget = getSkillResumeTarget(skill, saved.lastLessonId);
        setActiveLessonId(resumeTarget.lessonId);
        setLevel(resumeTarget.level);
        const savedVibeLevel = skill.id === "vibe-coding" ? skill.lessons.findIndex((item) => item.id === saved.lastLessonId) : -1;
        setVibeLevelIndex(savedVibeLevel >= 0 ? savedVibeLevel : 0);
        await saveSkillProgress(user.id, skill.id, saved, "learn");
      } catch {
        if (!cancelled) toast({ title: "অগ্রগতি লোড হয়নি", description: "পরে আবার চেষ্টা করো।", variant: "destructive" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [catalogLoading, navigate, requireAccess, skill, toast, trialLoading, user]);

  useEffect(() => {
    if (!user || !skill || loading) return;
    let lastTick = Date.now();
    const resetTick = () => { lastTick = Date.now(); };
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = Math.min(90, Math.max(0, Math.floor((now - lastTick) / 1000)));
      lastTick = now;
      if (document.visibilityState !== "visible" || elapsedSeconds < 5) return;
      const next = { ...progressRef.current, learningSeconds: progressRef.current.learningSeconds + elapsedSeconds };
      progressRef.current = next;
      setProgress(next);
      void saveSkillProgress(user.id, skill.id, next, "learn").catch(() => undefined);
    }, 30_000);
    document.addEventListener("visibilitychange", resetTick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", resetTick);
    };
  }, [loading, skill, user]);

  const lesson = useMemo(() => {
    if (!skill) return undefined;
    return skill.lessons.find((item) => item.id === activeLessonId)
      ?? skill.lessons.find((item) => item.id === progress.lastLessonId)
      ?? skill.lessons.find((item) => item.level === level)
      ?? skill.lessons[0];
  }, [activeLessonId, level, progress.lastLessonId, skill]);

  useEffect(() => {
    if (!user || !skill || !lesson) {
      setRewardEnabled(false);
      setRewardClaimed(false);
      return;
    }
    let active = true;
    const referenceId = `${skill.id}:${lesson.id}`;
    Promise.all([
      supabase.from("master_coin_reward_rules").select("enabled,coin_amount").eq("activity_key", "lesson").maybeSingle(),
      supabase.from("master_coin_reward_claims").select("id,status").eq("user_id", user.id).eq("activity_key", "lesson").eq("reference_id", referenceId).maybeSingle(),
    ]).then(([ruleResult, claimResult]) => {
      if (!active) return;
      setRewardEnabled(!ruleResult.error && ruleResult.data?.enabled === true && ruleResult.data.coin_amount !== null);
      setRewardClaimed(Boolean(claimResult.data));
    });
    return () => { active = false; };
  }, [lesson, skill, user]);

  const save = async (next: SkillProgressState) => {
    progressRef.current = next;
    setProgress(next);
    if (!user || !skill) return;
    setSaving(true);
    try {
      await saveSkillProgress(user.id, skill.id, next, "learn");
    } catch {
      toast({ title: "অগ্রগতি সংরক্ষণ হয়নি", description: "সংযোগ ফিরে এলে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const selectLesson = (item: SkillLesson) => {
    setLevel(item.level);
    if (skill?.id === "vibe-coding") {
      const selectedIndex = skill.lessons.findIndex((lessonItem) => lessonItem.id === item.id);
      if (selectedIndex >= 0) setVibeLevelIndex(selectedIndex);
    }
    setActiveLessonId(item.id);
    setQuizChoice(null);
    setQuizAnswered(false);
    const next: SkillProgressState = {
      ...progress,
      lastLessonId: item.id,
      history: [...progress.history, { lessonId: item.id, openedAt: new Date().toISOString() }].slice(-100),
    };
    void save(next);
  };

  const toggleCompleted = () => {
    if (!lesson) return;
    const exists = progress.completedLessonIds.includes(lesson.id);
    const next = {
      ...progress,
      completedLessonIds: exists ? progress.completedLessonIds.filter((id) => id !== lesson.id) : [...progress.completedLessonIds, lesson.id],
    };
    void save(next);
  };

  const toggleSaved = () => {
    if (!lesson) return;
    const exists = progress.savedLessonIds.includes(lesson.id);
    const next = {
      ...progress,
      savedLessonIds: exists ? progress.savedLessonIds.filter((id) => id !== lesson.id) : [...progress.savedLessonIds, lesson.id],
    };
    void save(next);
  };

  const submitQuiz = () => {
    if (!lesson || quizChoice === null) return;
    const score = quizChoice === lesson.quiz.answerIndex ? 1 : 0;
    setQuizAnswered(true);
    void save({ ...progress, quizScores: { ...progress.quizScores, [lesson.id]: score } });
  };

  const requestLessonReward = async () => {
    if (!user || !skill || !lesson || !rewardEnabled) return;
    const { data, error } = await supabase.rpc("claim_master_coin_reward", { _activity_key: "lesson", _reference_id: `${skill.id}:${lesson.id}` });
    if (error) {
      toast({ title: "Reward review request পাঠানো যায়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    setRewardClaimed(true);
    const duplicate = data && typeof data === "object" && !Array.isArray(data) && "duplicate" in data && data.duplicate === true;
    toast({ title: duplicate ? "এই পাঠের request আগেই পাঠানো হয়েছে" : "Reward review-তে পাঠানো হয়েছে", description: "অনুমোদিত হলে balance-এ যোগ হবে।" });
  };

  const nextLesson = () => {
    if (!skill || !lesson) return;
    const index = skill.lessons.findIndex((item) => item.id === lesson.id);
    const next = skill.lessons[index + 1];
    if (next) selectLesson(next);
  };

  if (!skill) return catalogLoading ? <AppLayout><div role="status" className="grid min-h-40 place-items-center text-xs text-muted-foreground">Skill লোড হচ্ছে…</div></AppLayout> : null;
  const isVibeCoding = skill.id === "vibe-coding";
  const completion = Math.round((progress.completedLessonIds.length / skill.lessons.length) * 100);
  const lessonsInLevel = isVibeCoding ? (skill.lessons[vibeLevelIndex] ? [skill.lessons[vibeLevelIndex]] : []) : skill.lessons.filter((item) => item.level === level);
  const activeVibeLevel = Math.max(0, skill.lessons.findIndex((item) => item.id === lesson?.id));

  return (
    <AppLayout wide>
      <header className="gradient-hero rounded-b-2xl px-5 pb-7 pt-6">
        <Button type="button" variant="ghost" onClick={() => navigate(skillPath(skill))} className="mb-3 h-8 gap-1 px-2 text-primary-foreground/90">
          <ArrowLeft className="h-4 w-4" /> {skill.name}
        </Button>
        <p className="text-[10px] text-primary-foreground/75">{skill.category}</p>
        <h1 className="mt-1 text-lg font-bold text-primary-foreground">{skill.icon} {skill.name} · শিখো</h1>
        <div className="mt-4 flex items-center justify-between text-[11px] text-primary-foreground/90">
          <span>{progress.completedLessonIds.length} / {skill.lessons.length} পাঠ সম্পন্ন</span>
          <span>{completion}%</span>
        </div>
        <Progress value={completion} className="mt-2 h-2 bg-primary-foreground/25" />
      </header>

      <main className="space-y-4 px-4 pb-24 pt-4">
        {!user && <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">Sign in না থাকলে অগ্রগতি শুধু এই পাতায় থাকবে; account-এ সংরক্ষণ করতে sign in করো।</p>}
        <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
          <span className="flex items-center gap-2 text-[11px] font-semibold text-foreground"><Clock3 className="h-4 w-4 text-primary" /> {progress.savedLessonIds.length}টি সংরক্ষিত পাঠ · {Math.floor(progress.learningSeconds / 60)} মিনিট শেখা</span>
          <span role="status" aria-live="polite" className="flex items-center gap-1 text-[10px] text-muted-foreground">{saving ? <><Loader2 className="h-3 w-3 animate-spin" />অগ্রগতি সংরক্ষণ হচ্ছে…</> : <><History className="h-3 w-3" />{progress.history.length} বার পড়া</>}</span>
        </div>

        {isVibeCoding ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="tablist" aria-label="Vibe Coding-এর ১০টি স্তর">
            {skill.lessons.map((item, index) => {
              const isSelected = vibeLevelIndex === index;
              const isDone = progress.completedLessonIds.includes(item.id);
              return <Button key={item.id} type="button" role="tab" aria-selected={isSelected} variant={isSelected ? "default" : "outline"} onClick={() => selectLesson(item)} className="h-9 justify-start gap-1.5 rounded-md px-2 text-[10px]">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-bold text-primary">{isDone ? <Check className="h-3 w-3" /> : index + 1}</span>Level {index + 1}
              </Button>;
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="শেখার স্তর">
            {LEVELS.map((item) => (
              <Button key={item.key} type="button" role="tab" aria-selected={level === item.key} variant={level === item.key ? "default" : "outline"}
                onClick={() => { setLevel(item.key); const first = skill.lessons.find((lessonItem) => lessonItem.level === item.key); if (first) selectLesson(first); }} className="rounded-md px-2 text-xs">
                {item.label}
              </Button>
            ))}
          </div>
        )}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="space-y-2">
            <h2 className="px-1 text-xs font-bold text-foreground">{isVibeCoding ? `Level ${vibeLevelIndex + 1} · ১০টি স্তরের কোর্স` : `${LEVELS.find((item) => item.key === level)?.label} স্তরের পাঠ`}</h2>
            {lessonsInLevel.map((item, index) => {
              const isSelected = item.id === lesson?.id;
              const isDone = progress.completedLessonIds.includes(item.id);
              return (
                <Button key={item.id} type="button" variant={isSelected ? "secondary" : "outline"} onClick={() => selectLesson(item)}
                  className="h-auto w-full justify-start gap-2 rounded-md p-2.5 text-left whitespace-normal">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">{isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}</span>
                  <span className="min-w-0 flex-1 text-[11px] leading-snug">{item.title}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </Button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center rounded-lg border border-border bg-card"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
          ) : lesson ? (
            <article className="min-w-0 rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase text-primary">{isVibeCoding ? `Level ${activeVibeLevel + 1} / 10` : LEVELS.find((item) => item.key === lesson.level)?.label}</p>
                  <h2 className="mt-1 text-base font-bold leading-snug text-foreground">{lesson.title}</h2>
                </div>
                <Button type="button" size="icon" variant="ghost" aria-label="পাঠ সংরক্ষণ" aria-pressed={progress.savedLessonIds.includes(lesson.id)} onClick={toggleSaved} className="h-8 w-8 shrink-0">
                  <Bookmark className={`h-4 w-4 ${progress.savedLessonIds.includes(lesson.id) ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                </Button>
              </div>
              <h3 className="mt-4 text-xs font-bold text-foreground">এই পাঠ শেষে</h3>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-muted-foreground">{lesson.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
              {lesson.explanation && <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{lesson.explanation}</p>}
              {lesson.resources?.length ? <div className="mt-4 border-t border-border pt-3"><h3 className="text-xs font-bold text-foreground">Learning resources</h3><div className="mt-2 space-y-1">{lesson.resources.map((resource) => <a key={`${resource.url}-${resource.label}`} href={resource.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 border-b border-border py-2 text-[10px] font-medium text-primary"><ExternalLink className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0 flex-1 truncate">{resource.kind === "video" ? "Video tutorial · " : "Article · "}{resource.label}</span></a>)}</div></div> : null}
              <h3 className="mt-4 text-xs font-bold text-foreground">প্রয়োজনীয় উপকরণ</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{lesson.tools.join(" · ")}</p>
              <h3 className="mt-4 text-xs font-bold text-foreground">ধাপে ধাপে</h3>
              <ol className="mt-1 list-decimal space-y-1.5 pl-4 text-[11px] leading-relaxed text-muted-foreground">{lesson.steps.map((step) => <li key={step}>{step}</li>)}</ol>
              <div className="mt-4 rounded-md bg-muted/50 p-3">
                <p className="text-[10px] font-bold text-foreground">উদাহরণ</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{lesson.example}</p>
              </div>
              <div className="mt-3 rounded-md border border-primary/20 p-3">
                <p className="text-[10px] font-bold text-foreground">নিজে অনুশীলন</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{lesson.practice}</p>
              </div>

              <div className="mt-4 border-t border-border pt-4">
                <h3 className="text-xs font-bold text-foreground">দ্রুত কুইজ</h3>
                <p className="mt-2 text-[11px] leading-relaxed text-foreground">{lesson.quiz.question}</p>
                <div className="mt-2 space-y-1.5">
                  {lesson.quiz.options.map((option, index) => (
                    <Button key={option} type="button" variant={quizChoice === index ? "secondary" : "outline"} disabled={quizAnswered} onClick={() => setQuizChoice(index)}
                      className="h-auto min-h-9 w-full justify-start whitespace-normal rounded-md px-2.5 py-2 text-left text-[11px]">
                      {option}
                    </Button>
                  ))}
                </div>
                {quizAnswered && <p className={`mt-2 text-[11px] leading-relaxed ${quizChoice === lesson.quiz.answerIndex ? "text-primary" : "text-destructive"}`}>
                  {quizChoice === lesson.quiz.answerIndex ? "সঠিক উত্তর। " : "এবার সঠিক উত্তরটি দেখে নাও। "}{lesson.quiz.explanation}
                </p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {!quizAnswered && <Button type="button" size="sm" disabled={quizChoice === null} onClick={submitQuiz}>উত্তর যাচাই</Button>}
                  <Button type="button" size="sm" variant={progress.completedLessonIds.includes(lesson.id) ? "secondary" : "outline"} onClick={toggleCompleted}>
                    <Check className="mr-1 h-3.5 w-3.5" />{progress.completedLessonIds.includes(lesson.id) ? "সম্পন্ন হয়েছে" : "পাঠ শেষ"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={nextLesson}>পরের পাঠ <ChevronRight className="ml-1 h-3.5 w-3.5" /></Button>
                  {user && rewardEnabled && progress.completedLessonIds.includes(lesson.id) && <Button type="button" size="sm" variant="outline" disabled={rewardClaimed} onClick={() => void requestLessonReward()} className="gap-1"><Coins className="h-3.5 w-3.5" />{rewardClaimed ? "Review pending" : "Reward review"}</Button>}
                </div>
              </div>
              <Button type="button" variant="ghost" onClick={() => navigate(`/chat?mode=ask&q=${encodeURIComponent(lesson.aiHelpPrompt ?? `"${skill.name}" — ${lesson.title} আরও উদাহরণসহ বাংলায় বুঝিয়ে দাও।`)}`)} className="mt-3 h-8 px-2 text-[10px] text-primary">
                <Sparkles className="mr-1 h-3.5 w-3.5" /> AI-কে জিজ্ঞেস করো
              </Button>
            </article>
          ) : null}
        </section>

        <section className="rounded-lg border border-border bg-card p-3">
          <h2 className="flex items-center gap-2 text-xs font-bold text-foreground"><History className="h-4 w-4 text-primary" /> শেখার ইতিহাস</h2>
          {progress.history.length ? (
            <ul className="mt-2 space-y-1.5">{progress.history.slice(-5).reverse().map((entry, index) => {
              const historyLesson = skill.lessons.find((item) => item.id === entry.lessonId);
              return <li key={`${entry.lessonId}-${entry.openedAt}-${index}`} className="text-[10px] leading-relaxed text-muted-foreground">{historyLesson?.title ?? entry.lessonId} · {new Date(entry.openedAt).toLocaleDateString()}</li>;
            })}</ul>
          ) : <p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"><LockKeyhole className="h-3 w-3" />পাঠ খুললে এখানে দেখা যাবে।</p>}
        </section>
      </main>
    </AppLayout>
  );
};

export default SkillLearnPage;