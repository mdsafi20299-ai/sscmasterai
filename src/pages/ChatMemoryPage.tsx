import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, CalendarDays, Clock3, History, Save, Trash2, ClipboardList, Plus } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import FancyToggle from "@/components/FancyToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_MEMORY_PROFILE, MAX_MEMORY_DESCRIPTION_LENGTH, parseMemoryProfile, type MemoryProfile } from "@/lib/memoryProfile";
import { addAiMemoryEntry, AI_MEMORY_CATEGORIES, AI_MEMORY_CATEGORY_LABELS, containsSensitiveMemory, parseAiMemories, type AiMemoryCategory, type AiMemoryEntry } from "@/lib/aiMemory";
import { supabase } from "@/integrations/supabase/client";
import { ACTIVITY_SCREEN_NAMES } from "@/lib/activityScreens";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type MemoryLog = { id: string; action: string; category: string; createdAt: string };

const parseMemoryLogs = (value: unknown): MemoryLog[] => Array.isArray(value)
  ? value.flatMap((item): MemoryLog[] => {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.action !== "string" || typeof item.createdAt !== "string") return [];
    return [{ id: item.id, action: item.action.slice(0, 40), category: typeof item.category === "string" ? item.category.slice(0, 40) : "memory", createdAt: item.createdAt }];
  }).slice(0, 20)
  : [];

const ChatMemoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [memory, setMemory] = useState<MemoryProfile>(DEFAULT_MEMORY_PROFILE);
  const [aiMemories, setAiMemories] = useState<AiMemoryEntry[]>([]);
  const [memoryLogs, setMemoryLogs] = useState<MemoryLog[]>([]);
  const [activity, setActivity] = useState<Array<{ screen_id: string; visits: number; last_visited_at: string }>>([]);
  const [newMemoryCategory, setNewMemoryCategory] = useState<AiMemoryCategory>("preferences");
  const [newMemoryContent, setNewMemoryContent] = useState("");
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [createdAt, setCreatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) { setActivity([]); return; }
    let active = true;
    void supabase.from("learning_activity").select("screen_id,visits,last_visited_at").eq("user_id", user.id)
      .order("last_visited_at", { ascending: false }).limit(12)
      .then(({ data }) => { if (active) setActivity(data ?? []); });
    return () => { active = false; };
  }, [user?.id]);

  const clearActivity = async () => {
    if (!user?.id) return;
    const { error } = await supabase.from("learning_activity").delete().eq("user_id", user.id);
    if (error) { toast({ title: "Activity মোছা যায়নি", variant: "destructive" }); return; }
    setActivity([]);
    toast({ title: "App activity মুছে ফেলা হয়েছে" });
  };

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.from("profiles")
      .select("full_name,ssc_batch,preferences,created_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          toast({ title: "Memory load হয়নি", description: "অ্যাকাউন্টের সংরক্ষিত তথ্য যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
          setLoading(false);
          return;
        }
        const preferences = isRecord(data?.preferences) ? data.preferences : {};
        const fallback = {
          name: data?.full_name || String(user.user_metadata?.full_name || ""),
          role: "Student",
          batch: data?.ssc_batch || String(user.user_metadata?.ssc_batch || ""),
          description: String(user.user_metadata?.profile_description || ""),
        };
        const stored = parseMemoryProfile(preferences.memoryProfile, fallback);
        setMemory({ ...stored, enabled: preferences.aiMemoryEnabled === true });
        setAiMemories(parseAiMemories(preferences.aiMemories));
        setMemoryLogs(parseMemoryLogs(preferences.memoryUpdateLogs));
        setHistoryEnabled(preferences.chatHistoryEnabled !== false);
        setCreatedAt(data?.created_at || user.created_at || "");
        setLoading(false);
      });
    return () => { active = false; };
  }, [toast, user]);

  const persist = async (nextMemory: MemoryProfile, nextHistoryEnabled: boolean, nextAiMemories: AiMemoryEntry[] = aiMemories, clear = false) => {
    if (!user?.id) {
      toast({ title: "সাইন ইন দরকার", description: "Memory এবং History অ্যাকাউন্টে সংরক্ষণ করতে সাইন ইন করো।", variant: "destructive" });
      return false;
    }
    setSaving(true);
    try {
      const { data: current, error: readError } = await supabase.from("profiles")
        .select("preferences,full_name,ssc_batch")
        .eq("user_id", user.id)
        .maybeSingle();
      if (readError) throw readError;
      if (!current) throw new Error("profile_missing");
      const personalFields = [nextMemory.name, nextMemory.role, nextMemory.batch, nextMemory.description];
      if (!clear && (personalFields.some((value) => containsSensitiveMemory(value)) || nextAiMemories.some((entry) => containsSensitiveMemory(entry.content)))) {
        toast({ title: "গোপন তথ্য Memory-তে রাখা যাবে না", description: "Password, code, key, email বা phone সরিয়ে আবার Save করো।", variant: "destructive" });
        return false;
      }
      const preferences = isRecord(current?.preferences) ? current.preferences : {};
      const profile = clear ? DEFAULT_MEMORY_PROFILE : parseMemoryProfile(nextMemory);
      const savedMemories = clear ? [] : parseAiMemories(nextAiMemories);
      const log: MemoryLog = { id: crypto.randomUUID(), action: clear ? "cleared" : "saved", category: "memory", createdAt: new Date().toISOString() };
      const nextLogs = [log, ...parseMemoryLogs(preferences.memoryUpdateLogs)].slice(0, 20);
      const nextPreferences = {
        ...preferences,
        aiMemoryEnabled: profile.enabled,
        aiMemory: clear ? "" : profile.description,
        memoryProfile: profile,
        aiMemories: savedMemories,
        memoryUpdateLogs: nextLogs,
        chatHistoryEnabled: nextHistoryEnabled,
      };
      const { error: updateError } = await supabase.from("profiles").update({
        full_name: clear ? current?.full_name ?? "" : profile.name.trim(),
        ssc_batch: clear ? current?.ssc_batch ?? "" : profile.batch.trim(),
        preferences: nextPreferences,
      }).eq("user_id", user.id);
      if (updateError) throw updateError;
      setMemory(profile);
      setAiMemories(savedMemories);
      setMemoryLogs(nextLogs);
      setHistoryEnabled(nextHistoryEnabled);
      window.dispatchEvent(new Event("ssc-chat-history-preference"));
      toast({ title: clear ? "Memory মুছে ফেলা হয়েছে" : "Memory সংরক্ষণ হয়েছে" });
      return true;
    } catch {
      toast({ title: "সংরক্ষণ হয়নি", description: "ইন্টারনেট যাচাই করে আবার চেষ্টা করো।", variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const clearMemory = async () => {
    const cleared = { ...DEFAULT_MEMORY_PROFILE };
    const saved = await persist(cleared, historyEnabled, [], true);
    if (saved) setMemory(cleared);
  };

  const addMemory = () => {
    const content = newMemoryContent.trim();
    if (!content) return;
    if (containsSensitiveMemory(content)) {
      toast({ title: "এই তথ্য Memory-তে রাখা যাবে না", description: "Password, code, key বা contact detail রাখো না।", variant: "destructive" });
      return;
    }
    const now = new Date().toISOString();
    const entry: AiMemoryEntry = { id: crypto.randomUUID(), category: newMemoryCategory, content, createdAt: now, updatedAt: now };
    setAiMemories((current) => addAiMemoryEntry(current, entry));
    setNewMemoryContent("");
  };

  const updateMemory = (key: keyof MemoryProfile, value: string | boolean) =>
    setMemory((current) => ({ ...current, [key]: value }));

  return (
    <AppLayout>
      <header className="header-dark flex items-center gap-3 px-4 pb-5 pt-5">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary-foreground/20 bg-primary-foreground/10">
          <Brain className="h-5 w-5 text-primary-foreground" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold text-primary-foreground/70">চ্যাট সেটিংস</p>
          <h1 className="truncate text-lg font-bold text-primary-foreground">AI Memory</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl space-y-5 px-4 py-5 pb-28">
        <section aria-busy={loading || saving} className="space-y-4 border-b border-border pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-foreground">ব্যক্তিগত Memory</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">চালু করলে শুধু তোমার দেওয়া পরিচয় ও পছন্দ AI উত্তর সাজাতে ব্যবহার করবে। Password বা গোপন credential এখানে দিও না।</p>
            </div>
            <FancyToggle value={memory.enabled} disabled={loading || saving} onChange={(value) => updateMemory("enabled", value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-foreground">নাম
              <Input value={memory.name} disabled={loading || saving} onChange={(event) => updateMemory("name", event.target.value)} maxLength={80} aria-label="Memory name" placeholder="তোমার নাম" />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-foreground">ভূমিকা
              <Input value={memory.role} disabled={loading || saving} onChange={(event) => updateMemory("role", event.target.value)} maxLength={60} aria-label="Memory role" placeholder="যেমন: শিক্ষার্থী" />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-foreground">Batch
              <Input value={memory.batch} disabled={loading || saving} onChange={(event) => updateMemory("batch", event.target.value)} maxLength={40} aria-label="Memory batch" placeholder="SSC batch" />
            </label>
            <div className="space-y-1.5 text-xs font-medium text-foreground">Date
              <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-muted/40 px-3 text-xs text-muted-foreground">
                <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
                <span>{createdAt ? new Date(createdAt).toLocaleDateString("bn-BD") : "অ্যাকাউন্ট তৈরির তারিখ"}</span>
              </div>
            </div>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-foreground">নিজের সম্পর্কে
            <Textarea value={memory.description} disabled={loading || saving} onChange={(event) => updateMemory("description", event.target.value)} maxLength={MAX_MEMORY_DESCRIPTION_LENGTH} rows={5} aria-label="Memory description" placeholder="পড়ার লক্ষ্য, কাজের প্রকল্প, পছন্দের ভাষা বা শেখার ধরন লিখো" />
            <span className="block text-right text-[10px] font-normal text-muted-foreground">{memory.description.length}/{MAX_MEMORY_DESCRIPTION_LENGTH}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void persist(memory, historyEnabled)} disabled={saving || loading || !user} className="gap-2">
              <Save className="h-4 w-4" />{saving ? "সংরক্ষণ হচ্ছে…" : "Save Memory"}
            </Button>
            <Button type="button" variant="outline" onClick={() => void clearMemory()} disabled={saving || loading || !user} className="gap-2">
              <Trash2 className="h-4 w-4" />Memory মুছো
            </Button>
          </div>
          {!user && <p className="text-xs text-muted-foreground">অ্যাকাউন্টে Memory রাখতে সাইন ইন করো।</p>}
          {loading && <p className="text-xs text-muted-foreground">তথ্য লোড হচ্ছে…</p>}
        </section>

        <section className="space-y-3 border-b border-border pb-5">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-sm font-bold text-foreground">Saved Memories</h2><p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">শুধু স্পষ্টভাবে সংরক্ষিত, নিরাপদ তথ্য AI-কে দেওয়া হয়; Memory বন্ধ থাকলে AI এগুলো ব্যবহার করবে না।</p></div>
            <span className="shrink-0 text-[10px] text-muted-foreground">{aiMemories.length}/50</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
            <label className="space-y-1.5 text-[10px] font-medium text-foreground">Memory category
              <Select value={newMemoryCategory} onValueChange={(value) => setNewMemoryCategory(value as AiMemoryCategory)}>
                <SelectTrigger aria-label="Memory category"><SelectValue /></SelectTrigger>
                <SelectContent>{AI_MEMORY_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{AI_MEMORY_CATEGORY_LABELS[category]}</SelectItem>)}</SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5 text-[10px] font-medium text-foreground">New memory
              <Textarea value={newMemoryContent} onChange={(event) => setNewMemoryContent(event.target.value)} maxLength={500} rows={2} placeholder="যা AI-কে মনে রাখতে বলছ" aria-label="New memory" />
            </label>
          </div>
          <Button type="button" variant="outline" onClick={addMemory} disabled={!newMemoryContent.trim() || aiMemories.length >= 50} className="h-9 gap-2 text-xs"><Plus className="h-4 w-4" />Memory যোগ করো</Button>
          {aiMemories.length ? (
            <div className="divide-y divide-border border-y border-border">
              {aiMemories.map((entry) => (
                <div key={entry.id} className="space-y-2 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-primary">{AI_MEMORY_CATEGORY_LABELS[entry.category]}</span>
                    <Button type="button" variant="ghost" size="icon" aria-label="Memory মুছো" title="Memory মুছো" onClick={() => setAiMemories((current) => current.filter((item) => item.id !== entry.id))} className="h-8 w-8"><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                  <Textarea value={entry.content} onChange={(event) => setAiMemories((current) => current.map((item) => item.id === entry.id ? { ...item, content: event.target.value.slice(0, 500), updatedAt: new Date().toISOString() } : item))} maxLength={500} rows={2} aria-label={`${AI_MEMORY_CATEGORY_LABELS[entry.category]} memory`} />
                </div>
              ))}
            </div>
          ) : <p className="border-y border-border py-5 text-center text-xs text-muted-foreground">এখনো কোনো saved memory নেই।</p>}
          <Button type="button" onClick={() => void persist(memory, historyEnabled, aiMemories)} disabled={saving || loading || !user} className="gap-2"><Save className="h-4 w-4" />Saved Memories সংরক্ষণ</Button>
        </section>

        <section className="space-y-3 border-b border-border pb-5" aria-label="App activity memory">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-sm font-bold text-foreground">App Activity Memory</h2><p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">AI Memory চালু থাকলে তুমি অ্যাপের কোন অংশ বেশি ব্যবহার করো তা মনে রাখা হয়, যাতে AI বুঝতে পারে তুমি এখন কী নিয়ে কাজ করছ। শুধু তুমিই এটা দেখতে ও মুছতে পারো; Temporary ও Incognito Chat-এ এটা ব্যবহার হয় না।</p></div>
            <Button type="button" variant="ghost" size="sm" disabled={!user || activity.length === 0} onClick={() => void clearActivity()} className="h-8 shrink-0 gap-1.5 text-xs text-destructive"><Trash2 className="h-3.5 w-3.5" />মুছো</Button>
          </div>
          {activity.length ? <ul className="divide-y divide-border border-y border-border">{activity.map((row) => <li key={row.screen_id} className="flex items-center justify-between gap-3 py-2 text-xs"><span className="font-medium text-foreground">{ACTIVITY_SCREEN_NAMES[row.screen_id] ?? row.screen_id}</span><span className="text-[10px] text-muted-foreground">{row.visits} বার · {new Date(row.last_visited_at).toLocaleDateString("bn-BD")}</span></li>)}</ul> : <p className="text-xs text-muted-foreground">এখনো কোনো activity জমা হয়নি।</p>}
        </section>

        <section className="space-y-3 border-b border-border pb-5">
          <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" /><h2 className="text-sm font-bold text-foreground">Memory Update Activity</h2></div>
          {memoryLogs.length ? <ul className="divide-y divide-border">{memoryLogs.slice(0, 8).map((log) => <li key={log.id} className="flex items-center justify-between gap-3 py-2 text-[10px] text-muted-foreground"><span>{log.action === "cleared" ? "Memory cleared" : "Memory saved"}</span><time>{new Date(log.createdAt).toLocaleString("bn-BD")}</time></li>)}</ul> : <p className="text-xs text-muted-foreground">এখনো কোনো Memory পরিবর্তন হয়নি।</p>}
        </section>

        <section className="space-y-3 border-b border-border pb-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div><h2 className="text-sm font-bold text-foreground">Chat History</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">বন্ধ করলে পরের চ্যাটগুলো আর সংরক্ষণ হবে না; আগের চ্যাট মুছে যাবে না।</p></div>
            </div>
            <FancyToggle value={historyEnabled} disabled={loading || saving} onChange={(value) => setHistoryEnabled(value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void persist(memory, historyEnabled)} disabled={saving || loading || !user}>History পছন্দ Save</Button>
            <Button type="button" variant="ghost" onClick={() => navigate("/chat-history")} className="gap-2"><History className="h-4 w-4" />History খুলুন</Button>
            <Button type="button" variant="ghost" onClick={() => navigate("/profile/ai-updates")} className="gap-2"><ClipboardList className="h-4 w-4" />Update requests</Button>
          </div>
        </section>

        <p className="text-[11px] leading-relaxed text-muted-foreground">Temporary ও Incognito Chat সংরক্ষণ করা হয় না এবং Memory-তেও পাঠানো হয় না। পুরোনো চ্যাটের তথ্য AI শুধু আগের আলোচনা জানতে চাইলে খোঁজে।</p>
      </main>
    </AppLayout>
  );
};

export default ChatMemoryPage;