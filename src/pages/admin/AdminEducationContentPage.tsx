import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, BookOpen, Plus, Save, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { EDUCATION_CURRICULUM, makeCurriculumTopicId } from "@/data/educationCurriculum";
import { EDUCATION_SIMULATIONS } from "@/data/educationSimulations";
import { buildEducationLessonPayload, parseEducationLesson } from "@/lib/educationLessons";
import { supabase } from "@/integrations/supabase/client";
import AdminSchoolLibrary from "@/components/admin/AdminSchoolLibrary";
import AdminPdfDocuments from "@/components/admin/AdminPdfDocuments";

type LessonRow = NonNullable<ReturnType<typeof parseEducationLesson>> & { published: boolean };
type LessonDraft = {
  id: string | null;
  topicId: string;
  group: string;
  subject: string;
  chapter: string;
  topic: string;
  title: string;
  lessonText: string;
  englishStory: string;
  bengaliMeaning: string;
  vocabulary: string;
  simulationId: string;
  published: boolean;
};

const newDraft = (): LessonDraft => ({ id: null, topicId: "", group: "", subject: "", chapter: "", topic: "", title: "", lessonText: "", englishStory: "", bengaliMeaning: "", vocabulary: "", simulationId: "", published: false });

const AdminEducationContentPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [draft, setDraft] = useState<LessonDraft>(newDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_list_education_lessons");
    if (error) {
      toast({ title: "পাঠের তালিকা আনা যায়নি", variant: "destructive" });
      setLessons([]);
    } else {
      const rows = (data ?? []).map((row) => {
        const lesson = parseEducationLesson(row);
        return lesson ? { ...lesson, published: row.published } : null;
      }).filter((row): row is LessonRow => row !== null);
      setLessons(rows);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => { void loadLessons(); }, [loadLessons]);

  const selectCurriculumTopic = (id: string) => {
    const topic = EDUCATION_CURRICULUM.find((item) => item.id === id);
    if (!topic) return;
    setDraft((current) => ({ ...current, topicId: topic.id, group: topic.group, subject: topic.subject, chapter: topic.chapter, topic: topic.topic, title: topic.topic, simulationId: topic.simulationId ?? "" }));
  };

  const editLesson = (lesson: LessonRow) => setDraft({
    id: lesson.id,
    topicId: lesson.topicId,
    group: lesson.group,
    subject: lesson.subject,
    chapter: lesson.chapter,
    topic: lesson.topic,
    title: lesson.title,
    lessonText: lesson.lessonText,
    englishStory: lesson.englishStory,
    bengaliMeaning: lesson.bengaliMeaning,
    vocabulary: lesson.vocabulary,
    simulationId: lesson.simulationId ?? "",
    published: lesson.published,
  });

  const reset = () => setDraft(newDraft());

  const saveLesson = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.title.trim() || draft.topic.trim();
    if (!title || !draft.subject.trim() || !draft.chapter.trim() || !draft.topic.trim() || !draft.lessonText.trim()) {
      toast({ title: "বিষয়, অধ্যায়, পাঠ ও পাঠ্য লিখতে হবে", variant: "destructive" });
      return;
    }
    if (draft.published && !window.confirm("এই পাঠটি শিক্ষার্থীদের জন্য প্রকাশ করবে?")) return;
    const topicId = draft.topicId || makeCurriculumTopicId(draft.group || draft.subject, draft.subject, draft.chapter, draft.topic);
    const { simulationId: rawSimulationId, ...lessonDraft } = draft;
    const simulationId = EDUCATION_SIMULATIONS.find((item) => item.id === rawSimulationId)?.id;
    const payload = buildEducationLessonPayload({ ...lessonDraft, topicId, title, ...(simulationId ? { simulationId } : {}) });
    setSaving(true);
    const { error } = draft.id
      ? await supabase.rpc("admin_upsert_education_lesson", {
        _id: draft.id,
        _title: title,
        _subject: draft.subject.trim(),
        _description: draft.chapter.trim(),
        _payload: payload,
        _published: draft.published,
      })
      : await supabase.rpc("admin_create_education_lesson", {
        _title: title,
        _subject: draft.subject.trim(),
        _description: draft.chapter.trim(),
        _payload: payload,
        _published: draft.published,
      });
    setSaving(false);
    if (error) {
      toast({ title: "পাঠ সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: draft.published ? "পাঠ প্রকাশিত" : "খসড়া সংরক্ষিত" });
    reset();
    await loadLessons();
  };

  const deleteLesson = async (lesson: LessonRow) => {
    if (!window.confirm(`“${lesson.title}” পাঠটি মুছে ফেলবে?`)) return;
    const { error } = await supabase.rpc("admin_delete_education_lesson", { _id: lesson.id });
    if (error) {
      toast({ title: "পাঠ মুছে ফেলা যায়নি", variant: "destructive" });
      return;
    }
    if (draft.id === lesson.id) reset();
    toast({ title: "পাঠ মুছে ফেলা হয়েছে" });
    await loadLessons();
  };

  return (
    <AdminLayout>
      <header className="header-dark flex items-center gap-3 px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="Admin home" onClick={() => navigate("/admin")} className="text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-primary-foreground/70">শিক্ষার বিষয়বস্তু</p><h1 className="text-xl font-bold text-primary-foreground">Learning Content</h1></div>
        <Button type="button" size="sm" variant="secondary" onClick={reset}><Plus className="h-4 w-4" />নতুন পাঠ</Button>
      </header>
      <AdminSchoolLibrary />
      <AdminPdfDocuments />
      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section className="space-y-4" aria-label="শিক্ষার পাঠ সম্পাদনা">
          <div className="border-b border-border pb-3"><h2 className="text-lg font-bold text-foreground">পাঠ তৈরি বা সম্পাদনা</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Draft হিসেবে রাখো, অথবা প্রকাশ করলে শিক্ষার্থীরা বিষয়ভিত্তিক পাঠে দেখতে পাবে। সব পরিবর্তন Admin audit history-তে থাকে।</p></div>
          <form onSubmit={saveLesson} className="space-y-3">
            <label className="block text-xs font-semibold text-muted-foreground">বিদ্যমান পাঠের সঙ্গে মিল<Select value={draft.topicId || undefined} onValueChange={selectCurriculumTopic}><SelectTrigger><SelectValue placeholder="ঐচ্ছিক: বিষয় তালিকা থেকে বেছে নাও" /></SelectTrigger><SelectContent>{EDUCATION_CURRICULUM.map((item) => <SelectItem key={item.id} value={item.id}>{item.group} · {item.subject} · {item.topic}</SelectItem>)}</SelectContent></Select></label>
            <div className="grid gap-3 sm:grid-cols-2"><Input value={draft.group} onChange={(event) => setDraft((current) => ({ ...current, group: event.target.value }))} placeholder="বিষয় বিভাগ" aria-label="বিষয় বিভাগ" required /><Input value={draft.subject} onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))} placeholder="বিষয়" aria-label="বিষয়" required /><Input value={draft.chapter} onChange={(event) => setDraft((current) => ({ ...current, chapter: event.target.value }))} placeholder="অধ্যায়" aria-label="অধ্যায়" required /><Input value={draft.topic} onChange={(event) => setDraft((current) => ({ ...current, topic: event.target.value }))} placeholder="পাঠের নাম" aria-label="পাঠের নাম" required /></div>
            <Input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} placeholder="প্রদর্শিত শিরোনাম" aria-label="প্রদর্শিত শিরোনাম" />
            <Textarea value={draft.lessonText} onChange={(event) => setDraft((current) => ({ ...current, lessonText: event.target.value }))} placeholder="মূল পাঠ্য" aria-label="মূল পাঠ্য" rows={6} required />
            <label className="block text-xs font-semibold text-muted-foreground">ঐচ্ছিক 3D মডেল<Select value={draft.simulationId || "none"} onValueChange={(value) => setDraft((current) => ({ ...current, simulationId: value === "none" ? "" : value }))}><SelectTrigger><SelectValue placeholder="3D মডেল যুক্ত করো" /></SelectTrigger><SelectContent><SelectItem value="none">এখন কোনো মডেল নয়</SelectItem>{EDUCATION_SIMULATIONS.map((simulation) => <SelectItem key={simulation.id} value={simulation.id}>{simulation.subject} · {simulation.topic}</SelectItem>)}</SelectContent></Select><span className="mt-1 block font-normal">শুধু বিদ্যমান ইন্টারঅ্যাকটিভ মডেল যুক্ত করা যায়; নতুন মডেলের জন্য আলাদা উন্নয়ন দরকার।</span></label>
            <Textarea value={draft.englishStory} onChange={(event) => setDraft((current) => ({ ...current, englishStory: event.target.value }))} placeholder="ঐচ্ছিক English story বা poem" aria-label="English story বা poem" rows={3} />
            <Textarea value={draft.bengaliMeaning} onChange={(event) => setDraft((current) => ({ ...current, bengaliMeaning: event.target.value }))} placeholder="ঐচ্ছিক বাংলা অর্থ" aria-label="বাংলা অর্থ" rows={3} />
            <Textarea value={draft.vocabulary} onChange={(event) => setDraft((current) => ({ ...current, vocabulary: event.target.value }))} placeholder="ঐচ্ছিক শব্দার্থ" aria-label="শব্দার্থ" rows={3} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3"><label className="flex items-center gap-2 text-sm font-medium text-foreground"><Switch checked={draft.published} onCheckedChange={(published) => setDraft((current) => ({ ...current, published }))} />শিক্ষার্থীদের জন্য প্রকাশ</label><Button type="submit" disabled={saving}>{saving ? "সংরক্ষণ হচ্ছে…" : <><Save className="h-4 w-4" />{draft.id ? "পরিবর্তন সংরক্ষণ" : "পাঠ সংরক্ষণ"}</>}</Button></div>
          </form>
        </section>
        <section className="space-y-3" aria-label="সংরক্ষিত পাঠ">
          <div className="flex items-end justify-between border-b border-border pb-3"><div><h2 className="text-lg font-bold text-foreground">সংরক্ষিত পাঠ</h2><p className="text-xs text-muted-foreground">{lessons.length}টি পাঠ</p></div></div>
          {loading ? <p className="py-8 text-center text-sm text-muted-foreground">লোড হচ্ছে…</p> : lessons.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">এখনও কোনো পাঠ নেই।</p> : lessons.map((lesson) => <article key={lesson.id} className="border-b border-border py-3"><div className="flex items-start gap-3"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><h3 className="font-bold text-foreground">{lesson.title}</h3><p className="mt-1 text-xs text-muted-foreground">{lesson.subject} · {lesson.chapter} · {lesson.topic}</p><p className="mt-1 text-[10px] font-semibold text-muted-foreground">{lesson.published ? "প্রকাশিত" : "খসড়া"}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`${lesson.title} সম্পাদনা`} onClick={() => editLesson(lesson)}><Save className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`${lesson.title} মুছুন`} onClick={() => void deleteLesson(lesson)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div></article>)}
        </section>
      </main>
    </AdminLayout>
  );
};

export default AdminEducationContentPage;