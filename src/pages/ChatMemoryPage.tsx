import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, CalendarDays, Clock3, History, Save, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import FancyToggle from "@/components/FancyToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_MEMORY_PROFILE, MAX_MEMORY_DESCRIPTION_LENGTH, parseMemoryProfile, type MemoryProfile } from "@/lib/memoryProfile";
import { supabase } from "@/integrations/supabase/client";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const ChatMemoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [memory, setMemory] = useState<MemoryProfile>(DEFAULT_MEMORY_PROFILE);
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const [createdAt, setCreatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        setHistoryEnabled(preferences.chatHistoryEnabled !== false);
        setCreatedAt(data?.created_at || user.created_at || "");
        setLoading(false);
      });
    return () => { active = false; };
  }, [toast, user]);

  const persist = async (nextMemory: MemoryProfile, nextHistoryEnabled: boolean, clear = false) => {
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
      const preferences = isRecord(current?.preferences) ? current.preferences : {};
      const profile = clear ? DEFAULT_MEMORY_PROFILE : parseMemoryProfile(nextMemory);
      const nextPreferences = {
        ...preferences,
        aiMemoryEnabled: profile.enabled,
        aiMemory: clear ? "" : profile.description,
        memoryProfile: profile,
        chatHistoryEnabled: nextHistoryEnabled,
      };
      const { error: updateError } = await supabase.from("profiles").update({
        full_name: clear ? current?.full_name ?? "" : profile.name.trim(),
        ssc_batch: clear ? current?.ssc_batch ?? "" : profile.batch.trim(),
        preferences: nextPreferences,
      }).eq("user_id", user.id);
      if (updateError) throw updateError;
      setMemory(profile);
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
    const saved = await persist(cleared, historyEnabled, true);
    if (saved) setMemory(cleared);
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
          </div>
        </section>

        <p className="text-[11px] leading-relaxed text-muted-foreground">Temporary ও Incognito Chat সংরক্ষণ করা হয় না এবং Memory-তেও পাঠানো হয় না। পুরোনো চ্যাটের তথ্য AI শুধু আগের আলোচনা জানতে চাইলে খোঁজে।</p>
      </main>
    </AppLayout>
  );
};

export default ChatMemoryPage;