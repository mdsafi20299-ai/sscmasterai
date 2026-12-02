import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, BookOpen, Clock3, FolderOpen, Plus, Save, Search, Trash2, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { clearSkillCatalogCache, skillFromCatalogRow } from "@/lib/skillCatalog";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type SkillRow = Database["public"]["Functions"]["admin_list_skill_catalog"]["Returns"][number];
type ProgressRow = Database["public"]["Functions"]["admin_list_skill_progress"]["Returns"][number];
type WorkspaceKind = SkillRow["workspace_kind"];
type LearningLevel = SkillRow["learning_level"];
type SkillDraft = {
  skillId: string;
  name: string;
  category: string;
  categoryKey: string;
  icon: string;
  description: string;
  learningLevel: LearningLevel;
  workspaceKind: WorkspaceKind;
  workspaceLabel: string;
  workspaceProfile: string;
  lessons: string;
  practiceTasks: string;
  published: boolean;
};

const blankDraft = (): SkillDraft => ({
  skillId: "", name: "", category: "AI & Technology", categoryKey: "ai_technology", icon: "📘",
  description: "", learningLevel: "beginner", workspaceKind: "planner", workspaceLabel: "Project Planner",
  workspaceProfile: "{}", lessons: "[]", practiceTasks: "[]", published: false,
});

const parseJson = (value: string): Json => JSON.parse(value) as Json;
const effectiveSkill = (row: SkillRow) => skillFromCatalogRow(row);

const AdminSkillCatalogPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [rows, setRows] = useState<SkillRow[]>([]);
  const [draft, setDraft] = useState<SkillDraft>(blankDraft);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progressRows, setProgressRows] = useState<ProgressRow[]>([]);
  const [progressSearch, setProgressSearch] = useState("");
  const [appliedProgressSearch, setAppliedProgressSearch] = useState("");
  const [progressLoading, setProgressLoading] = useState(true);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_list_skill_catalog");
    if (error) {
      toast({ title: "Skill তালিকা আনা যায়নি", variant: "destructive" });
      setRows([]);
    } else {
      setRows(data ?? []);
    }
    setLoading(false);
  }, [toast]);

  const loadProgress = useCallback(async () => {
    setProgressLoading(true);
    const { data, error } = await supabase.rpc("admin_list_skill_progress", {
      _query: appliedProgressSearch.trim() || null,
      _limit: 50,
      _offset: 0,
    });
    if (error) {
      toast({ title: "শিক্ষার্থীর progress আনা যায়নি", description: "Super Admin অনুমতি যাচাই করো।", variant: "destructive" });
      setProgressRows([]);
    } else {
      setProgressRows(data ?? []);
    }
    setProgressLoading(false);
  }, [appliedProgressSearch, toast]);

  useEffect(() => { void loadSkills(); }, [loadSkills]);
  useEffect(() => { void loadProgress(); }, [loadProgress]);

  const edit = (row: SkillRow) => {
    const skill = effectiveSkill(row);
    setEditing(true);
    setDraft({
      skillId: row.skill_id,
      name: row.name,
      category: row.category,
      categoryKey: row.category_key,
      icon: row.icon,
      description: row.description,
      learningLevel: row.learning_level,
      workspaceKind: row.workspace_kind,
      workspaceLabel: row.workspace_label,
      workspaceProfile: JSON.stringify(skill.workspaceProfile, null, 2),
      lessons: JSON.stringify(skill.lessons, null, 2),
      practiceTasks: JSON.stringify(skill.practiceTasks ?? [], null, 2),
      published: row.published,
    });
  };

  const reset = () => { setEditing(false); setDraft(blankDraft()); };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let workspaceProfile: Json;
    let lessons: Json;
    let practiceTasks: Json;
    try {
      workspaceProfile = parseJson(draft.workspaceProfile);
      lessons = parseJson(draft.lessons);
      practiceTasks = parseJson(draft.practiceTasks);
    } catch {
      toast({ title: "JSON তথ্য পড়া যায়নি", description: "Workspace, Lessons ও Practice Tasks-এর JSON গঠন যাচাই করো।", variant: "destructive" });
      return;
    }
    if (!draft.skillId.trim() || !draft.name.trim() || !draft.category.trim() || !draft.categoryKey.trim()) {
      toast({ title: "Skill ID, নাম ও বিভাগ পূরণ করো", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("admin_upsert_skill_catalog", {
      _skill_id: draft.skillId.trim().toLowerCase(),
      _name: draft.name.trim(),
      _category: draft.category.trim(),
      _category_key: draft.categoryKey.trim(),
      _icon: draft.icon.trim(),
      _description: draft.description.trim(),
      _learning_level: draft.learningLevel,
      _workspace_kind: draft.workspaceKind,
      _workspace_label: draft.workspaceLabel.trim(),
      _workspace_profile: workspaceProfile,
      _lessons: lessons,
      _practice_tasks: practiceTasks,
      _published: draft.published,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Skill সংরক্ষণ হয়নি", description: error.message, variant: "destructive" });
      return;
    }
    clearSkillCatalogCache();
    toast({ title: draft.published ? "Skill প্রকাশিত" : "Skill draft সংরক্ষিত" });
    reset();
    await loadSkills();
  };

  const remove = async (row: SkillRow) => {
    if (!window.confirm(`“${row.name}” শিক্ষার্থীদের তালিকা থেকে সরাবে? সংরক্ষিত course, progress ও projects অক্ষত থাকবে; পরে আবার প্রকাশ করা যাবে।`)) return;
    const { error } = await supabase.rpc("admin_delete_skill_catalog", { _skill_id: row.skill_id });
    if (error) {
      toast({ title: "Skill মুছে ফেলা যায়নি", description: error.message, variant: "destructive" });
      return;
    }
    clearSkillCatalogCache();
    if (draft.skillId === row.skill_id) reset();
    toast({ title: "Skill শিক্ষার্থীদের তালিকা থেকে সরানো হয়েছে" });
    await loadSkills();
  };

  return (
    <AdminLayout>
      <header className="header-dark flex items-center gap-3 px-5 pb-6 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="Admin home" onClick={() => navigate("/admin")} className="text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-primary-foreground/70">Super Admin · Catalog & learning content</p><h1 className="text-xl font-bold text-primary-foreground">Skill Catalog</h1></div>
        <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => navigate("/admin/rewards")} className="border-primary-foreground/30 text-primary-foreground"><Trophy className="h-4 w-4" />Ranking Rules</Button><Button type="button" size="sm" variant="secondary" onClick={reset}><Plus className="h-4 w-4" />নতুন Skill</Button></div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section className="space-y-3" aria-label="Skill catalog editor">
          <div className="border-b border-border pb-3"><h2 className="text-lg font-bold text-foreground">Skill, lesson ও workspace</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Draft হিসেবে রাখো বা প্রকাশ করলে শিক্ষার্থীরা Skill Center-এ দেখবে। পরিবর্তনগুলো Admin history-তে থাকে।</p></div>
          <form onSubmit={(event) => void save(event)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2"><Input value={draft.skillId} onChange={(event) => setDraft((current) => ({ ...current, skillId: event.target.value }))} placeholder="skill-id যেমন ai-engineering" aria-label="Skill ID" disabled={editing} required /><Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Skill-এর নাম" aria-label="Skill name" required /></div>
            <div className="grid gap-3 sm:grid-cols-2"><Input value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} placeholder="বিভাগ" aria-label="Skill category" required /><Input value={draft.categoryKey} onChange={(event) => setDraft((current) => ({ ...current, categoryKey: event.target.value }))} placeholder="বিভাগের ID" aria-label="Category ID" required /></div>
            <div className="grid gap-3 sm:grid-cols-2"><Input value={draft.icon} onChange={(event) => setDraft((current) => ({ ...current, icon: event.target.value }))} maxLength={40} placeholder="লোগো / emoji" aria-label="Skill logo" /><Input value={draft.workspaceLabel} onChange={(event) => setDraft((current) => ({ ...current, workspaceLabel: event.target.value }))} placeholder="Workspace নাম" aria-label="Workspace label" /></div>
            <Textarea value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} maxLength={1500} rows={2} placeholder="Skill-এর বিবরণ" aria-label="Skill description" />
            <div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-xs font-medium text-muted-foreground">Learning level<select value={draft.learningLevel} onChange={(event) => setDraft((current) => ({ ...current, learningLevel: event.target.value as LearningLevel }))} className="h-10 w-full border border-border bg-background px-3 text-xs text-foreground"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label className="space-y-1 text-xs font-medium text-muted-foreground">Workspace type<select value={draft.workspaceKind} onChange={(event) => setDraft((current) => ({ ...current, workspaceKind: event.target.value as WorkspaceKind }))} className="h-10 w-full border border-border bg-background px-3 text-xs text-foreground">{["code","design","content","finance","cyber","media","research","prompt","planner"].map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label></div>
            <label className="block space-y-1 text-xs font-medium text-muted-foreground">Workspace profile JSON<Textarea value={draft.workspaceProfile} onChange={(event) => setDraft((current) => ({ ...current, workspaceProfile: event.target.value }))} rows={4} aria-label="Workspace profile JSON" className="font-mono text-[10px]" /></label>
            <label className="block space-y-1 text-xs font-medium text-muted-foreground">Lesson course JSON<Textarea value={draft.lessons} onChange={(event) => setDraft((current) => ({ ...current, lessons: event.target.value }))} rows={7} aria-label="Lessons JSON" className="font-mono text-[10px]" /><span className="block text-[9px] leading-relaxed text-muted-foreground">প্রতিটি lesson-এর resources-এ অনুমোদিত HTTPS tutorial বা article link যোগ করা যায়।</span></label>
            <label className="block space-y-1 text-xs font-medium text-muted-foreground">Practice tasks JSON<Textarea value={draft.practiceTasks} onChange={(event) => setDraft((current) => ({ ...current, practiceTasks: event.target.value }))} rows={3} aria-label="Practice tasks JSON" className="font-mono text-[10px]" /></label>
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3"><label className="flex items-center gap-2 text-sm font-medium text-foreground"><Switch checked={draft.published} onCheckedChange={(published) => setDraft((current) => ({ ...current, published }))} />শিক্ষার্থীদের জন্য প্রকাশ</label><Button type="submit" disabled={saving}>{saving ? "সংরক্ষণ হচ্ছে…" : <><Save className="h-4 w-4" />{editing ? "পরিবর্তন সংরক্ষণ" : "Skill সংরক্ষণ"}</>}</Button></div>
          </form>
        </section>
        <section className="space-y-3" aria-label="Saved Skills">
          <div className="flex items-end justify-between border-b border-border pb-3"><div><h2 className="text-lg font-bold text-foreground">সংরক্ষিত Skill</h2><p className="text-xs text-muted-foreground">{rows.length}টি catalog entry</p></div></div>
          {loading ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">লোড হচ্ছে…</p> : rows.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">এখনও কোনো Skill নেই।</p> : rows.map((row) => { const skill = effectiveSkill(row); return <article key={row.skill_id} className="border-b border-border py-3"><div className="flex items-start gap-3"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><h3 className="font-bold text-foreground">{row.icon} {row.name}</h3><p className="mt-1 text-xs text-muted-foreground">{row.category} · {row.workspace_label}</p><p className="mt-1 text-[10px] font-semibold text-muted-foreground">{row.published ? "প্রকাশিত" : "প্রকাশিত নয়"} · {skill.lessons.length} lesson · {skill.practiceTasks?.length ?? 0} practice task</p></div><Button type="button" variant="ghost" size="icon" aria-label={`${row.name} সম্পাদনা`} onClick={() => edit(row)}><Save className="h-4 w-4" /></Button>{row.published && <Button type="button" variant="ghost" size="icon" aria-label={`${row.name} শিক্ষার্থীদের তালিকা থেকে সরাও`} onClick={() => void remove(row)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}</div></article>; })}
        </section>
        <section className="space-y-3 border-t border-border pt-5 lg:col-span-2" aria-label="Student Skill progress">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-foreground">Student Skill Progress</h2><p className="mt-1 text-xs text-muted-foreground">শুধু সাম্প্রতিক ৫০টি progress record দেখানো হয়; এখানে student record পরিবর্তন করা যায় না।</p></div><form onSubmit={(event) => { event.preventDefault(); setAppliedProgressSearch(progressSearch); }} className="flex w-full max-w-md gap-2"><Input value={progressSearch} onChange={(event) => setProgressSearch(event.target.value)} maxLength={100} placeholder="Student name বা SSC batch" aria-label="Student progress search" /><Button type="submit" size="icon" variant="outline" aria-label="Search student progress"><Search className="h-4 w-4" /></Button></form></div>
          {progressLoading ? <p role="status" className="py-5 text-center text-sm text-muted-foreground">Progress লোড হচ্ছে…</p> : progressRows.length === 0 ? <p className="border-y border-border py-4 text-xs text-muted-foreground">এই নামে কোনো saved Skill progress নেই।</p> : progressRows.map((row, index) => <article key={`${row.user_id}-${row.skill_id}-${index}`} className="flex min-w-0 flex-wrap items-center gap-2 border-b border-border py-3"><BookOpen className="h-4 w-4 shrink-0 text-primary" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-foreground">{row.full_name} · {row.skill_name}</p><p className="truncate text-[9px] text-muted-foreground">{row.ssc_batch ? `Batch ${row.ssc_batch} · ` : ""}{row.completed_lesson_ids.length} lesson completed · {Math.floor(row.learning_seconds / 3600)}h {Math.floor((row.learning_seconds % 3600) / 60)}m</p></div><span className="flex shrink-0 items-center gap-1 text-[9px] text-muted-foreground"><FolderOpen className="h-3 w-3" />{row.active_projects}</span><span className="flex shrink-0 items-center gap-1 text-[9px] text-muted-foreground"><Clock3 className="h-3 w-3" />{row.submitted_practices}</span></article>)}
          <p className="text-[9px] leading-relaxed text-muted-foreground">Ranking rules ও audited XP adjustments পরিচালনার জন্য <Button type="button" variant="link" onClick={() => navigate("/admin/rewards")} className="h-auto p-0 text-[9px]">Rewards & Ranking</Button> খুলো। Student rank শুধু verified XP ব্যবহার করে; আগের rank snapshot তৈরি করা হয় না।</p>
        </section>
      </main>
    </AdminLayout>
  );
};

export default AdminSkillCatalogPage;