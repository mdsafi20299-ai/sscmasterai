import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Headphones, Pause, Play, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { AUTHORIZED_MUSIC_TRACKS, isOfficialYoutubeTrack, matchesMusicTrackSearch, type AuthorizedTrack } from "@/data/tanveerEvanTracks";
import songLogo from "@/assets/song-logo.png.asset.json";

const SAD_FONK = /phonk|fonk|sad/i;

const MusicPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { track: activeTrack, playing, playTrack, togglePlayback, stopPlayback, keepPlaying, setKeepPlaying } = useMusicPlayer();
  const [catalog, setCatalog] = useState<AuthorizedTrack[]>(AUTHORIZED_MUSIC_TRACKS);
  const [query, setQuery] = useState("");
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
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="গান খুঁজো" aria-label="গান খুঁজো" className="rounded-full pl-9" /></div>
        <section aria-label="Sad Fonk">
          <h2 className="text-base font-black text-foreground">Sad Fonk</h2>
          {sadFonk.length ? <ul className="divide-y divide-border">{sadFonk.map((song) => <Row key={song.id} song={song} />)}</ul> : <p className="py-4 text-sm text-muted-foreground">এখনো কোনো Sad Fonk গান যোগ হয়নি।</p>}
        </section>
        <section aria-label="A-Z World All Song">
          <h2 className="text-base font-black text-foreground">A-Z World All Song</h2>
          <ul className="divide-y divide-border">{allSongs.map((song) => <Row key={song.id} song={song} />)}</ul>
        </section>
      </main>
    </AppLayout>
  );
};

export default MusicPage;
