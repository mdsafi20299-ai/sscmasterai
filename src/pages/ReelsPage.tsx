import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowLeft, Plus, X, BarChart3, Brain, Clapperboard, Clock3, FileVideo2, Loader2, Play, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

const BUCKET = "student-reels";
const MAX_FILE_SIZE = 100 * 1024 * 1024;
type ReelRow = Database["public"]["Tables"]["student_reels"]["Row"];
type Reel = ReelRow & { signedUrl: string | null };
type TabKey = "mindmap" | "playlist" | "analytics";
type MindMapData = { root: string; branches: string[] };

const mapFromJson = (value: Json, fallbackTitle: string, caption: string): MindMapData => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const data = value as Record<string, unknown>;
    const root = typeof data.root === "string" ? data.root : fallbackTitle;
    const branches = Array.isArray(data.branches) ? data.branches.filter((item): item is string => typeof item === "string") : [];
    return { root, branches };
  }
  return { root: fallbackTitle, branches: caption.split(/[\n,;]+/).map((part) => part.trim()).filter(Boolean) };
};

const formatDuration = (seconds: number | null) => {
  if (seconds === null || !Number.isFinite(seconds)) return "সময় জানা নেই";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const safeFileName = (name: string) => name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-80) || "video";

const ReelsPage = () => {
  const { user } = useAuth();
  const [reels, setReels] = useState<Reel[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("mindmap");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [mapRoot, setMapRoot] = useState("");
  const [mapBranches, setMapBranches] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingMap, setSavingMap] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [createMode, setCreateMode] = useState<"reel" | "post" | "story">("reel");

  const selectedReel = reels.find((reel) => reel.id === selectedId) ?? null;
  const orderedReels = useMemo(() => [...reels].sort((a, b) => a.playlist_order - b.playlist_order || b.created_at.localeCompare(a.created_at)), [reels]);

  const loadReels = useCallback(async () => {
    if (!user) {
      setReels([]);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from("student_reels").select("*").order("playlist_order", { ascending: true }).order("created_at", { ascending: false });
    if (error) {
      toast.error("ভিডিও তালিকা আনা যায়নি");
      setLoading(false);
      return;
    }
    const items = await Promise.all((data ?? []).map(async (reel) => {
      const { data: signed, error: signedError } = await supabase.storage.from(BUCKET).createSignedUrl(reel.file_path, 60 * 60);
      return { ...reel, signedUrl: signedError ? null : signed?.signedUrl ?? null };
    }));
    setReels(items);
    setSelectedId((previous) => previous && items.some((item) => item.id === previous) ? previous : items[0]?.id ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => { void loadReels(); }, [loadReels]);

  useEffect(() => {
    if (!selectedReel) return;
    const mindMap = mapFromJson(selectedReel.mind_map, selectedReel.title, selectedReel.caption);
    setMapRoot(mindMap.root);
    setMapBranches(mindMap.branches.join("\n"));
    setCaption(selectedReel.caption);
  }, [selectedReel?.id]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0] ?? null;
    if (!nextFile) return;
    if (!nextFile.type.startsWith("video/")) {
      toast.error("একটি ভিডিও ফাইল বেছে নাও");
      event.target.value = "";
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      toast.error("ভিডিও ফাইল ১০০ MB-এর মধ্যে হতে হবে");
      event.target.value = "";
      return;
    }
    setFile(nextFile);
    if (!title.trim()) setTitle(nextFile.name.replace(/\.[^.]+$/, ""));
  };

  const uploadReel = async () => {
    if (!user) {
      toast.error("ভিডিও যোগ করতে আগে লগইন করো");
      return;
    }
    if (!file || !title.trim()) {
      toast.error("ভিডিও ও শিরোনাম বেছে নাও");
      return;
    }
    setLoading(true);
    const path = `${user.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      toast.error("ভিডিও আপলোড হয়নি");
      setLoading(false);
      return;
    }
    const branches = caption.split(/[\n,;]+/).map((part) => part.trim()).filter(Boolean);
    const newMindMap: MindMapData = { root: title.trim(), branches };
    const { data: row, error: insertError } = await supabase.from("student_reels").insert({
      user_id: user.id,
      title: title.trim(),
      caption: caption.trim(),
      file_path: path,
      file_size: file.size,
      mime_type: file.type,
      mind_map: newMindMap as Json,
      playlist_order: reels.length,
    }).select("*").single();
    if (insertError || !row) {
      await supabase.storage.from(BUCKET).remove([path]);
      toast.error("ভিডিওর তথ্য সংরক্ষণ হয়নি");
      setLoading(false);
      return;
    }
    const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
    setReels((previous) => [...previous, { ...row, signedUrl: signed?.signedUrl ?? null }]);
    setSelectedId(row.id);
    setActiveTab("mindmap");
    setFile(null);
    setTitle("");
    setCaption("");
    toast.success("ভিডিও Reels তালিকায় যোগ হয়েছে");
    setLoading(false);
  };

  const saveMindMap = async () => {
    if (!selectedReel) return;
    setSavingMap(true);
    const branches = mapBranches.split("\n").map((part) => part.trim()).filter(Boolean);
    const mapData: MindMapData = { root: mapRoot.trim() || selectedReel.title, branches };
    const { error } = await supabase.from("student_reels").update({ caption: caption.trim(), mind_map: mapData as Json }).eq("id", selectedReel.id);
    if (error) toast.error("নোট সংরক্ষণ হয়নি");
    else {
      setReels((previous) => previous.map((reel) => reel.id === selectedReel.id ? { ...reel, caption: caption.trim(), mind_map: mapData as Json } : reel));
      toast.success("Mind map সংরক্ষণ হয়েছে");
    }
    setSavingMap(false);
  };

  const moveReel = async (reelId: string, direction: -1 | 1) => {
    const currentIndex = orderedReels.findIndex((reel) => reel.id === reelId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= orderedReels.length) return;
    const next = [...orderedReels];
    [next[currentIndex], next[nextIndex]] = [next[nextIndex], next[currentIndex]];
    const updates = await Promise.all(next.map((reel, index) => supabase.from("student_reels").update({ playlist_order: index }).eq("id", reel.id)));
    if (updates.some((result) => result.error)) {
      toast.error("Playlist-এর ক্রম বদলানো যায়নি");
      return;
    }
    setReels(next.map((reel, index) => ({ ...reel, playlist_order: index })));
  };

  const deleteReel = async (reel: Reel) => {
    if (!window.confirm(`“${reel.title}” মুছে ফেলবে?`)) return;
    const { error } = await supabase.from("student_reels").delete().eq("id", reel.id);
    if (error) {
      toast.error("ভিডিও মুছে ফেলা যায়নি");
      return;
    }
    await supabase.storage.from(BUCKET).remove([reel.file_path]);
    const remaining = reels.filter((item) => item.id !== reel.id);
    setReels(remaining);
    if (selectedId === reel.id) setSelectedId(remaining[0]?.id ?? null);
    toast.success("ভিডিও মুছে ফেলা হয়েছে");
  };

  const saveDuration = async (reelId: string, duration: number) => {
    if (!Number.isFinite(duration) || duration <= 0) return;
    const value = Math.floor(duration);
    const current = reels.find((reel) => reel.id === reelId);
    if (!current || current.duration_seconds === value) return;
    const { error } = await supabase.from("student_reels").update({ duration_seconds: value }).eq("id", reelId);
    if (!error) setReels((previous) => previous.map((reel) => reel.id === reelId ? { ...reel, duration_seconds: value } : reel));
  };

  const totalBytes = reels.reduce((total, reel) => total + reel.file_size, 0);
  const totalSeconds = reels.reduce((total, reel) => total + (reel.duration_seconds ?? 0), 0);

  return (
    <AppLayout>
      <main className="space-y-5 px-4 py-5">
        <header className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Clapperboard className="h-5 w-5" /></div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground">SSC Reels</h1>
            <p className="text-sm text-muted-foreground">তোমার ভিডিও, Playlist ও বিষয়ের মানচিত্র</p>
          </div>
        </header>

        {!user ? (
          <div className="border-y border-border py-8 text-center">
            <FileVideo2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium text-foreground">Reels ব্যবহার করতে লগইন করো</p>
          </div>
        ) : (
          <>
            <section aria-label="ভিডিও আপলোড" className={`space-y-3 rounded-2xl border border-border bg-card p-4 ${createMode === "reel" ? "" : "border-primary/30"}`}>
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground"><Upload className="h-4 w-4" /> {createMode === "reel" ? "নতুন Reel ভিডিও" : createMode === "post" ? "নতুন Post draft" : "নতুন Story draft"}</div>
              <label className="flex cursor-pointer items-center justify-between gap-3 border border-dashed border-border p-3 text-sm text-muted-foreground hover:bg-muted/40">
                <span className="min-w-0 truncate">{file?.name ?? "ভিডিও ফাইল বেছে নাও · সর্বোচ্চ ১০০ MB"}</span>
                <Upload className="h-4 w-4 shrink-0" />
                <input className="sr-only" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFile} />
              </label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="ভিডিওর শিরোনাম" aria-label="ভিডিওর শিরোনাম" />
              <Textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1200} rows={3} placeholder="মূল বিষয় বা নোট—প্রতি লাইনে একটি করে লিখো" aria-label="ভিডিওর বিষয় ও নোট" />
              <Button type="button" className="w-full gap-2" onClick={uploadReel} disabled={loading || !file || !title.trim()}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {loading ? "সংরক্ষণ হচ্ছে…" : "আপলোড ও যোগ করো"}
              </Button>
            </section>

            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabKey)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="mindmap" className="gap-1.5"><Brain className="h-4 w-4" /><span>Mind map</span></TabsTrigger>
                <TabsTrigger value="playlist" className="gap-1.5"><Play className="h-4 w-4" /><span>Playlist</span></TabsTrigger>
                <TabsTrigger value="analytics" className="gap-1.5"><BarChart3 className="h-4 w-4" /><span>Analytics</span></TabsTrigger>
              </TabsList>

              <TabsContent value="mindmap" className="space-y-4 pt-3">
                {selectedReel ? (
                  <>
                    {selectedReel.signedUrl && <video className="mx-auto aspect-[9/16] max-h-[72dvh] w-full max-w-[420px] rounded-2xl bg-black object-contain shadow-xl" controls playsInline preload="metadata" src={selectedReel.signedUrl} onLoadedMetadata={(event) => void saveDuration(selectedReel.id, event.currentTarget.duration)} />}
                    <div className="space-y-3">
                      <Input value={mapRoot} onChange={(event) => setMapRoot(event.target.value)} maxLength={100} aria-label="Mind map-এর মূল বিষয়" />
                      <Textarea value={mapBranches} onChange={(event) => setMapBranches(event.target.value)} maxLength={1200} rows={5} placeholder="প্রতি লাইনে একটি বিষয়" aria-label="Mind map-এর শাখা" />
                      <Textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1200} rows={3} placeholder="ভিডিওর নোট" aria-label="ভিডিওর নোট" />
                      <Button type="button" onClick={saveMindMap} disabled={savingMap || !mapRoot.trim()} className="w-full">{savingMap ? "সংরক্ষণ হচ্ছে…" : "Mind map ও নোট সংরক্ষণ"}</Button>
                      <p className="text-xs text-muted-foreground">মানচিত্রটি তোমার শিরোনাম ও লেখা নোট থেকে তৈরি; ভিডিওর কণ্ঠ/দৃশ্য স্বয়ংক্রিয়ভাবে বিশ্লেষণ করা হয় না।</p>
                    </div>
                  </>
                ) : <EmptyState loading={loading} onPlaylist={() => setActiveTab("playlist")} />}
              </TabsContent>

              <TabsContent value="playlist" className="space-y-3 pt-3">
                {orderedReels.length === 0 ? <EmptyState loading={loading} onPlaylist={() => setActiveTab("mindmap")} /> : orderedReels.map((reel, index) => (
                  <article key={reel.id} className={`space-y-2 border p-3 ${selectedId === reel.id ? "border-primary bg-primary/5" : "border-border"}`}>
                    <button type="button" onClick={() => { setSelectedId(reel.id); setActiveTab("mindmap"); }} className="flex w-full items-start gap-3 text-left">
                      <span className="grid h-9 w-9 shrink-0 place-items-center bg-muted text-foreground"><Play className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium text-foreground">{reel.title}</span>
                        <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span>{formatDuration(reel.duration_seconds)}</span><span>{formatBytes(reel.file_size)}</span></span>
                      </span>
                    </button>
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="ghost" size="icon" aria-label="উপরে সরাও" title="উপরে সরাও" onClick={() => void moveReel(reel.id, -1)} disabled={index === 0}><ArrowUp className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="নিচে সরাও" title="নিচে সরাও" onClick={() => void moveReel(reel.id, 1)} disabled={index === orderedReels.length - 1}><ArrowDown className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="ভিডিও মুছে ফেলো" title="ভিডিও মুছে ফেলো" onClick={() => void deleteReel(reel)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </article>
                ))}
              </TabsContent>

              <TabsContent value="analytics" className="space-y-4 pt-3">
                <div className="grid grid-cols-2 gap-3">
                  <Metric label="ভিডিও" value={String(reels.length)} icon={<Clapperboard className="h-4 w-4" />} />
                  <Metric label="মোট সময়" value={formatDuration(totalSeconds)} icon={<Clock3 className="h-4 w-4" />} />
                  <Metric label="ব্যবহৃত স্টোরেজ" value={formatBytes(totalBytes)} icon={<FileVideo2 className="h-4 w-4" />} />
                  <Metric label="Playlist সাজানো" value={`${reels.length}টি`} icon={<Play className="h-4 w-4" />} />
                </div>
                <p className="text-xs text-muted-foreground">এখানে তোমার সংরক্ষিত ভিডিওর তথ্য দেখা যায়; দর্শকসংখ্যা বা দেখার সময় এখনো ট্র্যাক করা হয় না।</p>
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </AppLayout>
  );
};

const EmptyState = ({ loading, onPlaylist }: { loading: boolean; onPlaylist: () => void }) => (
  <div className="border-y border-border py-8 text-center">
    {loading ? <Loader2 className="mx-auto mb-3 h-7 w-7 animate-spin text-muted-foreground" /> : <FileVideo2 className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />}
    <p className="font-medium text-foreground">{loading ? "ভিডিও আনা হচ্ছে…" : "এখনো কোনো ভিডিও নেই"}</p>
    {!loading && <Button type="button" variant="link" onClick={onPlaylist}>তালিকায় দেখো</Button>}
  </div>
);

const Metric = ({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) => (
  <div className="space-y-2 border border-border p-3">
    <div className="flex items-center gap-2 text-muted-foreground">{icon}<span className="text-xs">{label}</span></div>
    <p className="break-words text-lg font-semibold text-foreground">{value}</p>
  </div>
);

export default ReelsPage;