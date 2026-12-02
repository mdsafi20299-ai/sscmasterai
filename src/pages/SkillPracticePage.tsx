import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Clock3, FileUp, Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useTrial } from "@/contexts/TrialContext";
import { skillPath } from "@/data/skillRegistry";
import { useSkillById } from "@/hooks/useSkillCatalog";
import { parsePracticeAiResult, requestSkillPracticeAi, type PracticeAiResult } from "@/lib/skillPractice";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type AttemptRow = Database["public"]["Tables"]["skill_practice_attempts"]["Row"];
type PracticeAttachment = { path: string; name: string; mimeType: string; size: number };

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const safeFilename = (name: string) => name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 100) || "submission";

const SkillPracticePage = () => {
  const { skillId } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { requireAccess, trialLoading } = useTrial();
  const { skill, loading: catalogLoading } = useSkillById(skillId);
  const isAiPractice = pathname.endsWith("/practice-ai");
  const activityKey = isAiPractice ? "ai_practice" : "self_practice";
  const [lessonId, setLessonId] = useState(skill?.lessons[0]?.id ?? "");
  const lesson = useMemo(() => skill?.lessons.find((item) => item.id === lessonId) ?? skill?.lessons[0], [lessonId, skill]);
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [task, setTask] = useState(lesson?.practice ?? "");
  const [submission, setSubmission] = useState("");
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const [taskId, setTaskId] = useState(() => crypto.randomUUID());
  const [attachments, setAttachments] = useState<PracticeAttachment[]>([]);
  const [history, setHistory] = useState<AttemptRow[]>([]);
  const [feedback, setFeedback] = useState<PracticeAiResult | null>(null);
  const [working, setWorking] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [rewardEnabled, setRewardEnabled] = useState(false);

  useEffect(() => {
    if (catalogLoading || trialLoading) return;
    if (!skill || !requireAccess()) navigate("/skills-hub", { replace: true });
  }, [catalogLoading, navigate, requireAccess, skill, trialLoading]);

  useEffect(() => {
    setTask(skill?.practiceTasks[0] ?? lesson?.practice ?? "");
    setSubmission("");
    setFeedback(null);
    setAttemptId(crypto.randomUUID());
    setTaskId(crypto.randomUUID());
    setAttachments([]);
  }, [lesson?.id, skill?.id]);

  useEffect(() => {
    if (!user || !skill) {
      setHistory([]);
      setRewardEnabled(false);
      return;
    }
    let active = true;
    const load = async () => {
      const [attemptResult, rewardResult] = await Promise.all([
        supabase.from("skill_practice_attempts").select("*").eq("user_id", user.id).eq("skill_id", skill.id).eq("practice_mode", isAiPractice ? "ai" : "self").order("updated_at", { ascending: false }).limit(12),
        supabase.from("master_coin_reward_rules").select("activity_key,coin_amount,enabled").eq("activity_key", activityKey).maybeSingle(),
      ]);
      if (!active) return;
      if (!attemptResult.error) setHistory(attemptResult.data ?? []);
      setRewardEnabled(!rewardResult.error && rewardResult.data?.enabled === true && rewardResult.data.coin_amount !== null);
    };
    void load();
    return () => { active = false; };
  }, [activityKey, isAiPractice, skill, user]);

  const createAiTask = async () => {
    if (!user || !skill || !lesson) {
      toast({ title: "AI Practice করতে sign in করো" });
      return;
    }
    setWorking(true);
    try {
      const content = await requestSkillPracticeAi("skill-practice-generate", `Skill: ${skill.name}\nLesson: ${lesson.title}\nLevel: ${difficulty}\nExisting practice: ${lesson.practice}\n\nএকটি নতুন, স্বতন্ত্র, বাস্তবে করা যায় এমন ${difficulty} challenge দাও। বাংলায় ১টি সংক্ষিপ্ত task, প্রত্যাশিত deliverable এবং ৩টি যাচাই-মানদণ্ড দাও। সমাধান লিখবে না।`);
      setTask(content.trim());
      setTaskId(crypto.randomUUID());
      setAttemptId(crypto.randomUUID());
      setSubmission("");
      setFeedback(null);
    } catch (error) {
      toast({ title: "AI challenge তৈরি হয়নি", description: error instanceof Error ? error.message : "পরে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setWorking(false);
    }
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!user) {
      toast({ title: "ফাইল জমা দিতে sign in করো" });
      return;
    }
    const next: PracticeAttachment[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_BYTES) {
        toast({ title: `${file.name} খুব বড়`, description: "প্রতি file সর্বোচ্চ ২৫ MB হতে পারে।", variant: "destructive" });
        continue;
      }
      if (attachments.length + next.length >= 10) {
        toast({ title: "সর্বোচ্চ ১০টি file যোগ করা যাবে" });
        break;
      }
      const path = `${user.id}/${attemptId}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
      const { error } = await supabase.storage.from("skill-practice-files").upload(path, file, { contentType: file.type, upsert: false });
      if (error) {
        toast({ title: `${file.name} আপলোড হয়নি`, variant: "destructive" });
        continue;
      }
      next.push({ path, name: file.name, mimeType: file.type, size: file.size });
    }
    setAttachments((current) => [...current, ...next]);
  };

  const removeAttachment = async (file: PracticeAttachment) => {
    if (user) await supabase.storage.from("skill-practice-files").remove([file.path]);
    setAttachments((current) => current.filter((item) => item.path !== file.path));
  };

  const saveAttempt = async (status: "draft" | "submitted", result: PracticeAiResult | null = feedback) => {
    if (!user || !skill || !lesson) {
      toast({ title: "Practice history সংরক্ষণ করতে sign in করো" });
      return false;
    }
    const payload = {
      id: attemptId,
      user_id: user.id,
      skill_id: skill.id,
      task_id: taskId,
      practice_mode: isAiPractice ? "ai" as const : "self" as const,
      task_text: task,
      submission_text: submission,
      ai_feedback: isAiPractice ? result?.feedback ?? null : null,
      ai_score: isAiPractice ? result?.score ?? null : null,
      status,
      difficulty,
      attachments: JSON.parse(JSON.stringify(attachments)) as Json,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from("skill_practice_attempts").upsert(payload, { onConflict: "id" });
    if (error) {
      toast({ title: "Practice সংরক্ষণ হয়নি", description: "আবার চেষ্টা করো।", variant: "destructive" });
      return false;
    }
    const { data } = await supabase.from("skill_practice_attempts").select("*").eq("id", attemptId).maybeSingle();
    if (data) setHistory((current) => [data, ...current.filter((item) => item.id !== data.id)].slice(0, 12));
    return true;
  };

  const saveDraft = async () => {
    setSavingDraft(true);
    await saveAttempt("draft");
    setSavingDraft(false);
    toast({ title: "Draft সংরক্ষিত" });
  };

  const submitPractice = async () => {
    if (!submission.trim()) {
      toast({ title: "তোমার কাজ লিখে বা file দিয়ে জমা দাও" });
      return;
    }
    setWorking(true);
    let aiResult: PracticeAiResult | null = null;
    try {
      if (isAiPractice) {
        if (!user || !skill || !lesson) throw new Error("login_required");
        const content = await requestSkillPracticeAi("skill-practice", `Skill: ${skill.name}\nLesson: ${lesson.title}\nDifficulty: ${difficulty}\nPractice task:\n${task}\n\nStudent submission:\n${submission}\n\nউত্তরটি একটি সহায়ক শিক্ষক হিসেবে মূল্যায়ন করো। কেবল JSON object দাও: {"score": 0 থেকে 100 পূর্ণসংখ্যা, "feedback": "বাংলায় সংক্ষিপ্ত ব্যাখ্যা", "strengths": ["..."], "improvements": ["..."], "next_task": "পরের ছোট অনুশীলন"}. প্রমাণহীন দাবি কোরো না; কাজ অসম্পূর্ণ হলে তা বলো।`);
        aiResult = parsePracticeAiResult(content);
        setFeedback(aiResult);
      }
      const saved = await saveAttempt("submitted", aiResult);
      if (saved) toast({ title: "Practice জমা হয়েছে", description: isAiPractice ? "AI feedback সংরক্ষিত হয়েছে। এই স্কোর leaderboard-এ যোগ হয় না।" : "তোমার কাজ practice history-তে সংরক্ষিত হয়েছে।" });
    } catch (error) {
      toast({ title: "Practice জমা হয়নি", description: error instanceof Error ? error.message : "পরে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setWorking(false);
    }
  };

  const claimReward = async () => {
    if (!user || !rewardEnabled) return;
    const { data, error } = await supabase.rpc("claim_master_coin_reward", { _activity_key: activityKey, _reference_id: attemptId });
    if (error) {
      toast({ title: "Reward review request পাঠানো যায়নি", description: "এটি আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    const duplicate = data && typeof data === "object" && !Array.isArray(data) && "duplicate" in data && data.duplicate === true;
    toast({ title: duplicate ? "এই Practice-এর reward আগেই পাঠানো হয়েছে" : "Reward review-তে পাঠানো হয়েছে", description: "অনুমোদিত হলে balance-এ যোগ হবে।" });
  };

  const startNew = () => {
    setAttemptId(crypto.randomUUID());
    setTaskId(crypto.randomUUID());
    setTask(skill?.practiceTasks[0] ?? lesson?.practice ?? "");
    setSubmission("");
    setAttachments([]);
    setFeedback(null);
  };

  if (!skill || !lesson) return catalogLoading ? <AppLayout><div role="status" className="grid min-h-40 place-items-center text-xs text-muted-foreground">Skill লোড হচ্ছে…</div></AppLayout> : null;

  return (
    <AppLayout wide>
      <header className="gradient-hero rounded-b-2xl px-5 pb-6 pt-5">
        <Button type="button" variant="ghost" onClick={() => navigate(skillPath(skill))} className="mb-2 h-8 gap-1 px-2 text-primary-foreground/90"><ArrowLeft className="h-4 w-4" />{skill.name}</Button>
        <p className="text-[10px] text-primary-foreground/75">{skill.category}</p>
        <h1 className="mt-1 text-lg font-bold text-primary-foreground">{isAiPractice ? "AI দিয়ে Practice" : "নিজে Practice"}</h1>
        <p className="mt-1 text-[11px] text-primary-foreground/85">{skill.name} · task, submission ও progress</p>
      </header>

      <main className="mx-auto grid max-w-5xl gap-4 px-4 pb-24 pt-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="min-w-0 flex-1 text-[10px] font-medium text-muted-foreground">পাঠ বেছে নাও
              <select aria-label="Practice lesson" value={lesson.id} onChange={(event) => setLessonId(event.target.value)} className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground">{skill.lessons.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
            </label>
            <label className="text-[10px] font-medium text-muted-foreground">কঠিনতা
              <select aria-label="Challenge difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} className="mt-1 h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"><option value="beginner">শুরু</option><option value="intermediate">মাঝারি</option><option value="advanced">উন্নত</option></select>
            </label>
          </div>

          {skill.practiceTasks.length > 0 && <label className="block space-y-1 text-[10px] font-medium text-muted-foreground">প্রকাশিত practice task
            <select aria-label="Published practice task" value={task} onChange={(event) => { setTask(event.target.value); setTaskId(crypto.randomUUID()); setAttemptId(crypto.randomUUID()); setSubmission(""); setFeedback(null); }} className="h-10 w-full border border-border bg-background px-2 text-xs text-foreground">{skill.practiceTasks.map((taskOption, index) => <option key={`${index}-${taskOption.slice(0, 24)}`} value={taskOption}>{taskOption.slice(0, 120)}</option>)}</select>
          </label>}

          <article className="space-y-3 border-y border-border py-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-foreground">{isAiPractice ? "বর্তমান challenge" : "অনুশীলনের কাজ"}</h2>
              {isAiPractice && <Button type="button" size="sm" variant="outline" disabled={working || !user} onClick={() => void createAiTask()} className="gap-1.5"><Sparkles className="h-3.5 w-3.5" />AI task</Button>}
            </div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{task}</p>
            {isAiPractice && <p className="text-[10px] text-muted-foreground">AI request-এ ১০ credits ও ১টি দৈনিক message লাগে; free allowance শেষ হলে Premium বা পরের দিনের allowance প্রয়োজন।</p>}
          </article>

          <label className="block space-y-2 text-xs font-semibold text-foreground">তোমার কাজ
            <Textarea value={submission} onChange={(event) => setSubmission(event.target.value)} maxLength={20000} rows={8} placeholder="কীভাবে কাজটি করলে, কী ফল পেয়েছ বা কোথায় আটকে গেছ লিখো…" />
          </label>

          <div className="space-y-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border px-3 py-3 text-xs text-muted-foreground"><FileUp className="h-4 w-4" />কাজের file যোগ করো<input type="file" multiple accept="application/pdf,text/plain,image/png,image/jpeg,image/webp,audio/*,video/*" className="sr-only" onChange={(event) => { void uploadFiles(event.target.files); event.target.value = ""; }} /></label>
            {attachments.map((file) => <div key={file.path} className="flex items-center justify-between gap-2 border-b border-border py-1 text-[10px] text-foreground"><span className="min-w-0 truncate">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span><Button type="button" size="sm" variant="ghost" onClick={() => void removeAttachment(file)} className="h-7 px-2">বাদ</Button></div>)}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void saveDraft()} disabled={working || savingDraft || !user} className="gap-2"><Clock3 className="h-4 w-4" />{savingDraft ? "সংরক্ষণ…" : "Draft রাখো"}</Button>
            <Button type="button" onClick={() => void submitPractice()} disabled={working || !submission.trim()} className="gap-2">{working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{working ? "যাচাই হচ্ছে…" : isAiPractice ? "AI-কে জমা দাও" : "Practice জমা দাও"}</Button>
            <Button type="button" variant="ghost" onClick={startNew} disabled={working} className="gap-2"><RotateCcw className="h-4 w-4" />নতুন কাজ</Button>
            {rewardEnabled && history.some((row) => row.id === attemptId && row.status === "submitted") && <Button type="button" variant="outline" onClick={() => void claimReward()} className="gap-2"><Check className="h-4 w-4" />Reward review</Button>}
          </div>
        </section>

        <aside className="space-y-4">
          {feedback && <section className="space-y-3 border-y border-border py-4" aria-live="polite">
            <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-foreground">AI feedback</h2>{feedback.score !== null && <span className="text-sm font-bold text-primary">{feedback.score}/100</span>}</div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{feedback.feedback}</p>
            {feedback.strengths.length > 0 && <div><p className="text-[10px] font-semibold text-foreground">যা ভালো হয়েছে</p><ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] text-muted-foreground">{feedback.strengths.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>}
            {feedback.improvements.length > 0 && <div><p className="text-[10px] font-semibold text-foreground">পরেরবার উন্নতি</p><ul className="mt-1 list-disc space-y-1 pl-4 text-[10px] text-muted-foreground">{feedback.improvements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>}
            {feedback.nextTask && <p className="border-l-2 border-primary pl-2 text-[10px] text-muted-foreground">পরের ধাপ: {feedback.nextTask}</p>}
            <p className="text-[9px] text-muted-foreground">এই AI score শুধু শেখার feedback; এটি verified Bangladesh ranking score নয়।</p>
          </section>}

          <section className="space-y-2 border-y border-border py-4">
            <h2 className="text-sm font-bold text-foreground">Practice history</h2>
            {!user && <p className="text-[10px] text-muted-foreground">History account-এ রাখতে sign in করো।</p>}
            {user && history.length === 0 && <p className="text-[10px] text-muted-foreground">এখনো কোনো saved practice নেই।</p>}
            {history.map((row) => <article key={row.id} className="border-b border-border py-2 last:border-0">
              <div className="flex items-start justify-between gap-2"><p className="min-w-0 text-[11px] font-semibold text-foreground">{row.task_text.slice(0, 100) || "Practice draft"}</p><span className="shrink-0 text-[9px] text-muted-foreground">{row.status === "draft" ? "Draft" : "Submitted"}</span></div>
              {row.ai_score !== null && <p className="mt-1 text-[10px] text-primary">AI feedback score · {row.ai_score}/100</p>}
              <time className="mt-1 block text-[9px] text-muted-foreground">{new Date(row.updated_at).toLocaleString("bn-BD")}</time>
            </article>)}
          </section>
          <p className="text-[9px] leading-relaxed text-muted-foreground">Practice files private storage-এ থাকে এবং শুধু তোমার account থেকেই দেখা যায়। AI feedback নিজে থেকেই coin বা rank বাড়ায় না।</p>
        </aside>
      </main>
    </AppLayout>
  );
};

export default SkillPracticePage;