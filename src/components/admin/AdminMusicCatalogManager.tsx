import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { matchesCatalogSearch, type CatalogSong } from "@/lib/musicCatalog";

type Entry = Database["public"]["Tables"]["music_catalog_entries"]["Row"];
const LANGUAGES = ["bn", "hi", "en", "ko", "ur", "es", "fr", "ja", "ar", "tr", "de", "it", "te", "instrumental"];
const searchUrl = (title: string, artist: string) => `https://music.youtube.com/search?q=${encodeURIComponent(`${title} ${artist}`).replace(/%20/g, "+")}`;

/** Super Admin catalog editor; every write is re-checked by the Super Admin row policies. */
const AdminMusicCatalogManager = () => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ title: "", artist: "", language: "bn", country: "Bangladesh", genre: "", tags: "", popularity: "50" });

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("music_catalog_entries").select("*").order("popularity", { ascending: false }).order("sort_order");
    if (error) toast.error("Song catalog আনা যায়নি");
    setEntries(data ?? []);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const visible = useMemo(() => entries.filter((entry) => matchesCatalogSearch(entry as CatalogSong, search)).slice(0, 80), [entries, search]);

  const update = async (entry: Entry, patch: Partial<Entry>) => {
    setBusy(entry.id);
    const { error } = await supabase.from("music_catalog_entries").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", entry.id);
    setBusy(null);
    if (error) { toast.error("পরিবর্তন সংরক্ষণ হয়নি"); return; }
    setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, ...patch } : item));
  };
  const move = (entry: Entry, direction: -1 | 1) => void update(entry, { sort_order: entry.sort_order + direction * 15 });
  const remove = async (entry: Entry) => {
    if (!window.confirm(`"${entry.title}" catalog থেকে মুছে ফেলবে?`)) return;
    setBusy(entry.id);
    const { error } = await supabase.from("music_catalog_entries").delete().eq("id", entry.id);
    setBusy(null);
    if (error) { toast.error("মুছে ফেলা যায়নি"); return; }
    setEntries((current) => current.filter((item) => item.id !== entry.id));
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const popularity = Math.min(100, Math.max(0, Number(form.popularity) || 0));
    setBusy("new");
    const { error } = await supabase.from("music_catalog_entries").insert({
      title: form.title.trim(), artist: form.artist.trim(), language: form.language, country: form.country.trim() || "International",
      genre: form.genre.trim() || null, tags: form.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean), popularity,
      sort_order: (entries.reduce((max, item) => Math.max(max, item.sort_order), 0) || 0) + 10, external_url: searchUrl(form.title.trim(), form.artist.trim()),
    });
    setBusy(null);
    if (error) { toast.error(error.code === "23505" ? "এই গান ও শিল্পী আগেই আছে" : "গান যোগ হয়নি"); return; }
    toast.success("গান catalog-এ যোগ হয়েছে");
    setForm((current) => ({ ...current, title: "", artist: "", genre: "", tags: "" }));
    await load();
  };

  return (
    <section aria-label="Song catalog management" className="space-y-4 border-t border-border pt-5">
      <div>
        <h2 className="text-sm font-bold text-foreground">Song Catalog ({entries.length})</h2>
        <p className="text-xs text-muted-foreground">শুধু গানের তথ্য; শ্রোতারা YouTube Music-এ গানটি খোলে। Popularity ৯০+ হলে Popular-এ আগে দেখায়।</p>
      </div>
      <form onSubmit={(event) => void add(event)} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={160} placeholder="গানের নাম" aria-label="Catalog song title" />
        <Input value={form.artist} onChange={(event) => setForm({ ...form, artist: event.target.value })} maxLength={160} placeholder="শিল্পী" aria-label="Catalog artist" />
        <select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })} aria-label="Catalog language" className="h-10 rounded-md border border-border bg-background px-3 text-sm">{LANGUAGES.map((code) => <option key={code} value={code}>{code}</option>)}</select>
        <Input value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} maxLength={80} placeholder="দেশ" aria-label="Catalog country" />
        <Input value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} maxLength={60} placeholder="Genre" aria-label="Catalog genre" />
        <Input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} placeholder="popular, trending, romantic" aria-label="Catalog tags" />
        <Input type="number" min={0} max={100} value={form.popularity} onChange={(event) => setForm({ ...form, popularity: event.target.value })} aria-label="Catalog popularity" />
        <Button type="submit" disabled={busy !== null || !form.title.trim() || !form.artist.trim()}>{busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}গান যোগ করো</Button>
      </form>
      <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Catalog-এ খুঁজো" aria-label="Search catalog" />
      {loading ? <Loader2 className="h-4 w-4 animate-spin text-primary" aria-label="লোড হচ্ছে" /> : (
        <ul className="divide-y divide-border border-y border-border">
          {visible.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-2 py-2">
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-foreground">{entry.title}</p><p className="truncate text-[10px] text-muted-foreground">{entry.artist} · {entry.language} · {entry.country} · {entry.is_active ? "Active" : "Hidden"}</p></div>
              <Input type="number" min={0} max={100} defaultValue={entry.popularity} aria-label={`${entry.title} popularity`} onBlur={(event) => { const value = Math.min(100, Math.max(0, Number(event.target.value) || 0)); if (value !== entry.popularity) void update(entry, { popularity: value }); }} className="h-8 w-16" />
              <Button type="button" size="icon" variant="ghost" aria-label={`${entry.title} উপরে নাও`} disabled={busy === entry.id} onClick={() => move(entry, -1)} className="h-8 w-8"><ArrowUp className="h-4 w-4" /></Button>
              <Button type="button" size="icon" variant="ghost" aria-label={`${entry.title} নিচে নাও`} disabled={busy === entry.id} onClick={() => move(entry, 1)} className="h-8 w-8"><ArrowDown className="h-4 w-4" /></Button>
              <Button type="button" size="sm" variant={entry.is_active ? "outline" : "default"} disabled={busy === entry.id} onClick={() => void update(entry, { is_active: !entry.is_active })}>{entry.is_active ? "Hide" : "Show"}</Button>
              <Button type="button" size="icon" variant="ghost" aria-label={`${entry.title} মুছে ফেলো`} disabled={busy === entry.id} onClick={() => void remove(entry)} className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default AdminMusicCatalogManager;
