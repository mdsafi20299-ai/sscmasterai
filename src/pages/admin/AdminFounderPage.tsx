import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { parseFounderProfile, type FounderProfile } from "@/lib/founderProfile";

export default function AdminFounderPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<FounderProfile | null>(null);
  const [published, setPublished] = useState(true);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-founder-profile"],
    queryFn: async () => {
      const { data: row, error } = await supabase.from("founder_profile").select("content,published").eq("id", "main").maybeSingle();
      if (error) throw error;
      return row;
    },
  });
  useEffect(() => {
    const parsed = parseFounderProfile(data?.content);
    if (parsed) setDraft(parsed);
    if (data) setPublished(data.published);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!draft?.name.trim() || !draft.biography.trim()) throw new Error("নাম ও biography লিখতে হবে।");
      const { error } = await supabase.rpc("admin_save_founder_profile", { _content: draft as unknown as Json, _published: published });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast({ title: published ? "Founder Profile প্রকাশিত" : "Founder Profile খসড়া সংরক্ষিত" });
      await queryClient.invalidateQueries({ queryKey: ["admin-founder-profile"] });
      await queryClient.invalidateQueries({ queryKey: ["founder-profile"] });
    },
    onError: (error) => toast({ title: "সংরক্ষণ হয়নি", description: error.message, variant: "destructive" }),
  });

  const update = <K extends keyof FounderProfile>(key: K, value: FounderProfile[K]) => setDraft((current) => current ? { ...current, [key]: value } : current);
  const updateJourney = (key: keyof FounderProfile["journey"], value: string) => setDraft((current) => current ? { ...current, journey: { ...current.journey, [key]: value } } : current);

  return <AdminLayout>
    <header className="header-dark flex items-center gap-3 px-5 pb-6 pt-6"><Button type="button" variant="ghost" size="icon" aria-label="Admin home" onClick={() => navigate("/admin")} className="text-primary-foreground"><ArrowLeft /></Button><div><p className="text-[11px] font-semibold text-primary-foreground/70">About Us</p><h1 className="text-xl font-bold text-primary-foreground">Founder Profile Editor</h1></div></header>
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      {isLoading || !draft ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">Profile লোড হচ্ছে…</p> : <>
        <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2"><Input aria-label="Founder name" value={draft.name} onChange={(e) => update("name", e.target.value)} /><Input aria-label="Founder বাংলা নাম" value={draft.banglaName} onChange={(e) => update("banglaName", e.target.value)} /><Input aria-label="Professional title" value={draft.title} onChange={(e) => update("title", e.target.value)} /><Input aria-label="Position" value={draft.position} onChange={(e) => update("position", e.target.value)} /><Input aria-label="Country" value={draft.country} onChange={(e) => update("country", e.target.value)} /><Input aria-label="Location" value={draft.location} onChange={(e) => update("location", e.target.value)} /><Input aria-label="Industry" value={draft.industry} onChange={(e) => update("industry", e.target.value)} /></section>
        <section className="space-y-3"><Textarea aria-label="Founder biography" rows={7} value={draft.biography} onChange={(e) => update("biography", e.target.value)} /><Textarea aria-label="Vision" rows={3} value={draft.vision} onChange={(e) => update("vision", e.target.value)} /><Textarea aria-label="Mission" rows={3} value={draft.mission} onChange={(e) => update("mission", e.target.value)} /><Textarea aria-label="Founder message" rows={5} value={draft.message} onChange={(e) => update("message", e.target.value)} /><Textarea aria-label="Professional interests, এক লাইনে একটি" rows={7} value={draft.interests.join("\n")} onChange={(e) => update("interests", e.target.value.split("\n").map((item) => item.trim()).filter(Boolean))} /></section>
        <section className="space-y-3"><div className="flex items-center justify-between border-b border-border pb-3"><h2 className="font-bold">Projects</h2><Button type="button" size="sm" variant="outline" onClick={() => update("projects", [...draft.projects, { name: "", description: "", status: "Concept" }])}><Plus className="h-4 w-4" />Project</Button></div>{draft.projects.map((project, index) => <div key={index} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2"><Input aria-label={`Project ${index + 1} name`} placeholder="Project name" value={project.name} onChange={(e) => update("projects", draft.projects.map((item, i) => i === index ? { ...item, name: e.target.value } : item))} /><Input aria-label={`Project ${index + 1} status`} placeholder="Concept / Live product" value={project.status} onChange={(e) => update("projects", draft.projects.map((item, i) => i === index ? { ...item, status: e.target.value } : item))} /><Textarea aria-label={`Project ${index + 1} description`} className="sm:col-span-2" value={project.description} onChange={(e) => update("projects", draft.projects.map((item, i) => i === index ? { ...item, description: e.target.value } : item))} /><Button type="button" variant="ghost" size="sm" aria-label={`Project ${index + 1} মুছুন`} onClick={() => update("projects", draft.projects.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4 text-destructive" />মুছুন</Button></div>)}</section>
        <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">{(Object.keys(draft.journey) as Array<keyof FounderProfile["journey"]>).map((key) => <label key={key} className="text-xs font-semibold capitalize text-muted-foreground">{key}<Input className="mt-1" aria-label={`Journey ${key}`} value={draft.journey[key]} onChange={(e) => updateJourney(key, e.target.value)} /></label>)}</section>
        <div className="sticky bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-elevated"><label className="flex items-center gap-2 text-sm font-medium"><Switch checked={published} onCheckedChange={setPublished} />প্রকাশিত</label><Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Founder Profile সংরক্ষণ</Button></div>
      </>}
    </main>
  </AdminLayout>;
}
