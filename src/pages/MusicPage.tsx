import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, Headphones, Pause, Play, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { AUTHORIZED_MUSIC_TRACKS, isOfficialYoutubeTrack, matchesMusicTrackSearch, type AuthorizedTrack } from "@/data/tanveerEvanTracks";
import songLogo from "@/assets/song-logo.png.asset.json";
import { MUSIC_CATEGORIES, filterCatalog, isMusicCategoryId, languageLabel, type CatalogSong } from "@/lib/musicCatalog";

const SAD_FONK = /phonk|fonk|sad/i;

const MusicPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { track: activeTrack, playing, playTrack, togglePlayback, stopPlayback, keepPlaying, setKeepPlaying } = useMusicPlayer();
  const [catalog, setCatalog] = useState<AuthorizedTrack[]>(AUTHORIZED_MUSIC_TRACKS);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const categoryParam = searchParams.get("cat");
  const category = isMusicCategoryId(categoryParam) ? categoryParam : "popular";
  const updateParam = (key: string, value: string) => setSearchParams((current) => { const next = new URLSearchParams(current); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  const setQuery = (value: string) => updateParam("q", value);
  const catalogQuery = useQuery({
    queryKey: ["music-catalog", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("music_catalog_entries").select("id,title,artist,album,language,country,genre,tags,popularity,sort_order,external_url").eq("is_active", true);
      if (error) throw error;
      return (data ?? []) as CatalogSong[];
    },
  });
  const catalogSongs = useMemo(() => filterCatalog(catalogQuery.data ?? [], category, query), [catalogQuery.data, category, query]);
  const keepRef = useRef(keepPlaying);
  keepRef.current = keepPlaying;

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    void Promise.all([
      supabase.from("music_songs").select("*").eq("is_active", true).order("title"),
      supabase.from("music_singers").select("id,name"),
    ]).then(([songs, singers]) => {
      if (!active) return;
      const names = new Map((singers.data ?? []).map((row) => [row.id, row.name]));
      const mapped = (songs.data ?? []).map((song) => ({ id: song.id, title: song.title, artist: names.get(song.singer_id) ?? "SSC Music", videoId: song.video_id, sourceUrl: song.source_url, language: song.language, category: song.category, isFeatured: song.is_featured, genre: song.genre ?? undefined })).filter(isOfficialYoutubeTrack);
      if (mapped.length) setCatalog(mapped);
    });
    return () => { active = false; };
  }, [user?.id]);

  // Without the Audio option, music stops when leaving this screen.
  useEffect(() => () => { if (!keepRef.current) stopPlayback(); }, [stopPlayback]);

  const filtered = useMemo(() => catalog.filter((song) => matchesMusicTrackSearch(song, query)), [catalog, query]);
  const sadFonk = useMemo(() => filtered.filter((song) => SAD_FONK.test(`${song.title} ${song.genre ?? ""} ${song.category ?? ""}`)), [filtered]);
  const allSongs = useMemo(() => [...filtered].sort((a, b) => a.title.localeCompare(b.title)), [filtered]);

  const onPlay = (song: AuthorizedTrack) => {
    if (activeTrack?.id === song.id) togglePlayback();
    else playTrack(song, catalog);
  };
  const onAudio = (song: AuthorizedTrack) => {
    if (activeTrack?.id !== song.id) { setKeepPlaying(true); playTrack(song, catalog); return; }
    setKeepPlaying(!keepPlaying);
  };

  const Row = ({ song }: { song: AuthorizedTrack }) => {
    const active = activeTrack?.id === song.id;
    const isPlaying = active && playing;
    const keep = active && keepPlaying;
    return (
      <li className="flex min-w-0 items-center gap-3 py-2.5">
        <img src={songLogo.url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-foreground">{song.title}</p><p className="truncate text-[11px] text-muted-foreground">{song.artist}</p></div>
        <Button type="button" size="icon" variant={isPlaying ? "default" : "outline"} aria-label={`${isPlaying ? "Stop" : "Play"} ${song.title}`} onClick={() => onPlay(song)} className="h-9 w-9 shrink-0 rounded-full">{isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
        <Button type="button" size="icon" variant={keep ? "default" : "ghost"} aria-pressed={keep} aria-label={`Keep playing everywhere: ${song.title}`} title="সব জায়গায় চলবে" onClick={() => onAudio(song)} className="h-9 w-9 shrink-0 rounded-full"><Headphones className="h-4 w-4" /></Button>
      </li>
    );
  };

  return (
    <AppLayout wide>
      <header className="flex items-center gap-3 px-4 pb-3 pt-5">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></Button>
        <img src={songLogo.url} alt="" className="h-9 w-9 rounded-xl" />
        <h1 className="text-lg font-black text-foreground">Song 🤫</h1>
      </header>
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-32">
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="গান, শিল্পী বা ভাষা খুঁজো" aria-label="গান খুঁজো" className="rounded-full pl-9" /></div>
        <nav aria-label="Song categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide">
          {MUSIC_CATEGORIES.map((item) => <Button key={item.id} type="button" size="sm" variant={category === item.id ? "default" : "outline"} aria-pressed={category === item.id} onClick={() => updateParam("cat", item.id === "popular" ? "" : item.id)} className="h-8 shrink-0 rounded-full px-3 text-xs">{item.label}</Button>)}
        </nav>
        <section aria-label="Song library">
          <div className="flex items-baseline justify-between gap-2"><h2 className="text-base font-black text-foreground">{MUSIC_CATEGORIES.find((item) => item.id === category)?.label}</h2><span className="text-[11px] text-muted-foreground">{catalogSongs.length} songs</span></div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">গানটি বৈধ streaming সেবায় (YouTube Music) খুলবে; এখানে কোনো অডিও রাখা হয় না।</p>
          {catalogQuery.isLoading ? <p className="py-4 text-sm text-muted-foreground">গানের তালিকা আসছে…</p> : catalogQuery.isError ? <div className="py-4 text-sm text-muted-foreground">গানের তালিকা আনা যায়নি। <Button type="button" variant="link" className="h-auto p-0" onClick={() => void catalogQuery.refetch()}>আবার চেষ্টা করো</Button></div> : catalogSongs.length ? (
            <ul className="divide-y divide-border">{catalogSongs.map((song) => (
              <li key={song.id} className="flex min-w-0 items-center gap-3 py-2.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-sm font-black text-muted-foreground">{song.title.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-foreground">{song.title}</p><p className="truncate text-[11px] text-muted-foreground">{song.artist} · {languageLabel(song.language)} · {song.country}</p></div>
                <a href={song.external_url} target="_blank" rel="noopener noreferrer" aria-label={`${song.title} YouTube Music-এ শোনো`} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold text-foreground"><ExternalLink className="h-3.5 w-3.5" />শোনো</a>
              </li>
            ))}</ul>
          ) : <p className="py-4 text-sm text-muted-foreground">এই খোঁজে কোনো গান পাওয়া যায়নি।</p>}
        </section>
        <section aria-label="Sad Fonk">
          <h2 className="text-base font-black text-foreground">Sad Fonk</h2>
          {sadFonk.length ? <ul className="divide-y divide-border">{sadFonk.map((song) => <Row key={song.id} song={song} />)}</ul> : <p className="py-4 text-sm text-muted-foreground">এখনো কোনো Sad Fonk গান যোগ হয়নি।</p>}
        </section>
        <section aria-label="A-Z World All Song">
          <h2 className="text-base font-black text-foreground">A-Z World All Song</h2>
          <p className="text-[11px] text-muted-foreground">এই গানগুলো অ্যাপেই বাজানো যায় (official video)।</p>
          <ul className="divide-y divide-border">{allSongs.map((song) => <Row key={song.id} song={song} />)}</ul>
        </section>
      </main>
    </AppLayout>
  );
};

export default MusicPage;
