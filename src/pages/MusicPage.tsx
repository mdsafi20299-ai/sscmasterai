import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Heart, ListMusic, Loader2, Music2, Play, Search, Settings, UserRound, Volume2, VolumeX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { AUTHORIZED_MUSIC_TRACKS, isOfficialYoutubeTrack, matchesMusicTrackSearch, type AuthorizedTrack } from "@/data/tanveerEvanTracks";

type MusicView = "all" | "famous" | "trending" | "most-played" | "favorites" | "recent" | "playlist" | "english" | "hindi" | "bangla" | "new";
type SingerRow = { id: string; name: string; channel_url: string; region: string; is_featured: boolean };
type MusicRow = AuthorizedTrack & { createdAt?: string; singerId: string; albumName?: string };

const readIds = (key: string) => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
};

const MusicPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { track: activeTrack, playing, volume, setPlayerVolume, playTrack } = useMusicPlayer();
  const [catalog, setCatalog] = useState<MusicRow[]>(AUTHORIZED_MUSIC_TRACKS.map((item) => ({ ...item, singerId: item.artist.toLocaleLowerCase().replace(/ /g, "-") })));
  const [singers, setSingers] = useState<SingerRow[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [playlist, setPlaylist] = useState<string[]>([]);
  const [playlistId, setPlaylistId] = useState<string | null>(null);
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [view, setView] = useState<MusicView>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [providerInfoOpen, setProviderInfoOpen] = useState(false);

  const loadMusic = useCallback(async () => {
    setLoading(true);
    if (!user?.id) {
      setFavorites(readIds("ssc-music-favorites:device"));
      setRecent(readIds("ssc-music-recent:device"));
      setPlaylist(readIds("ssc-music-playlist:device"));
      setLoading(false);
      return;
    }
    const [songResult, singerResult, favoriteResult, historyResult, playlistResult, albumResult] = await Promise.all([
      supabase.from("music_songs").select("*").eq("is_active", true).order("is_featured", { ascending: false }).order("title"),
      supabase.from("music_singers").select("*").order("is_featured", { ascending: false }).order("name"),
      supabase.from("music_favorites").select("song_id").eq("user_id", user.id),
      supabase.from("music_listening_history").select("song_id, played_at").eq("user_id", user.id).order("played_at", { ascending: false }).limit(50),
      supabase.from("music_playlists").select("id").eq("user_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle(),
      supabase.from("music_albums").select("id, name"),
    ]);
    const singerRows = (singerResult.data ?? []) as SingerRow[];
    const singerMap = new Map(singerRows.map((singer) => [singer.id, singer.name]));
    const albumMap = new Map((albumResult.data ?? []).map((album) => [album.id, album.name]));
    const mappedSongs = (songResult.data ?? []).map((song) => ({
      id: song.id,
      title: song.title,
      artist: singerMap.get(song.singer_id) ?? "SSC Music",
      singerId: song.singer_id,
      videoId: song.video_id,
      sourceUrl: song.source_url,
      language: song.language,
      category: song.category,
      isFeatured: song.is_featured,
      genre: song.genre ?? undefined,
      createdAt: song.created_at,
      albumName: song.album_id ? albumMap.get(song.album_id) ?? "" : "",
    })).filter(isOfficialYoutubeTrack);
    if (mappedSongs.length) setCatalog(mappedSongs);
    setSingers(singerRows);
    setFavorites((favoriteResult.data ?? []).map((row) => row.song_id));
    const historyRows = historyResult.data ?? [];
    setRecent([...new Set(historyRows.map((row) => row.song_id))]);
    const counts = new Map<string, number>();
    historyRows.forEach((row) => counts.set(row.song_id, (counts.get(row.song_id) ?? 0) + 1));
    setPlayCounts(Object.fromEntries(counts));
    setPlaylistId(playlistResult.data?.id ?? null);
    if (playlistResult.data?.id) {
      const { data: trackRows } = await supabase.from("music_playlist_songs").select("song_id").eq("playlist_id", playlistResult.data.id);
      setPlaylist((trackRows ?? []).map((row) => row.song_id));
    } else {
      setPlaylist([]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { void loadMusic(); }, [loadMusic]);

  useEffect(() => {
    if (user?.id) return;
    try {
      localStorage.setItem("ssc-music-favorites:device", JSON.stringify(favorites));
      localStorage.setItem("ssc-music-recent:device", JSON.stringify(recent));
      localStorage.setItem("ssc-music-playlist:device", JSON.stringify(playlist));
    } catch { /* The official player remains usable when device storage is unavailable. */ }
  }, [favorites, playlist, recent, user?.id]);

  const list = useMemo(() => {
    let source = catalog;
    if (view === "favorites") source = source.filter((item) => favorites.includes(item.id));
    if (view === "recent") source = recent.map((id) => catalog.find((item) => item.id === id)).filter((item): item is MusicRow => Boolean(item));
    if (view === "playlist") source = playlist.map((id) => catalog.find((item) => item.id === id)).filter((item): item is MusicRow => Boolean(item));
    if (view === "famous") source = source.filter((item) => item.isFeatured || item.category === "famous");
    if (view === "trending") source = source.filter((item) => item.category === "trending");
    if (view === "most-played") source = source.filter((item) => (playCounts[item.id] ?? 0) > 0).sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0));
    if (view === "english") source = source.filter((item) => item.language === "en");
    if (view === "hindi") source = source.filter((item) => item.language === "hi");
    if (view === "bangla") source = source.filter((item) => item.language === "bn");
    if (view === "new") source = source.filter((item) => item.category === "new").sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).slice(0, 20);
    return source.filter((item) => matchesMusicTrackSearch(item, query));
  }, [catalog, favorites, playCounts, playlist, query, recent, view]);

  const recordRecent = async (id: string) => {
    if (user?.id) {
      const { error } = await supabase.from("music_listening_history").insert({ user_id: user.id, song_id: id });
      if (error) return;
    }
    setRecent((current) => [id, ...current.filter((entry) => entry !== id)].slice(0, 50));
  };

  const startTrack = (selected: MusicRow) => {
    if (!isOfficialYoutubeTrack(selected)) return;
    playTrack(selected, catalog);
    void recordRecent(selected.id);
  };

  const toggleFavorite = async (id: string) => {
    const exists = favorites.includes(id);
    if (user?.id) {
      const result = exists
        ? await supabase.from("music_favorites").delete().eq("user_id", user.id).eq("song_id", id)
        : await supabase.from("music_favorites").insert({ user_id: user.id, song_id: id });
      if (result.error) return;
    }
    setFavorites((current) => exists ? current.filter((entry) => entry !== id) : [id, ...current]);
  };

  const togglePlaylist = async (id: string) => {
    const exists = playlist.includes(id);
    if (user?.id) {
      let activePlaylistId = playlistId;
      if (!activePlaylistId) {
        const { data, error } = await supabase.from("music_playlists").insert({ user_id: user.id, name: "My Playlist" }).select("id").single();
        if (error || !data) return;
        activePlaylistId = data.id;
        setPlaylistId(data.id);
      }
      const result = exists
        ? await supabase.from("music_playlist_songs").delete().eq("playlist_id", activePlaylistId).eq("song_id", id)
        : await supabase.from("music_playlist_songs").insert({ playlist_id: activePlaylistId, song_id: id, position: playlist.length });
      if (result.error) return;
    }
    setPlaylist((current) => exists ? current.filter((entry) => entry !== id) : [...current, id]);
  };

  const views: Array<{ id: MusicView; label: string; icon: typeof Music2 }> = [
    { id: "all", label: "সব গান", icon: Music2 },
    { id: "famous", label: "Famous", icon: Play },
    { id: "trending", label: "Trending", icon: Play },
    { id: "most-played", label: "আমার Most played", icon: Music2 },
    { id: "favorites", label: "পছন্দের", icon: Heart },
    { id: "recent", label: "সম্প্রতি", icon: Play },
    { id: "playlist", label: "আমার Playlist", icon: ListMusic },
    { id: "english", label: "English", icon: Music2 },
    { id: "hindi", label: "Hindi", icon: Music2 },
    { id: "bangla", label: "বাংলা", icon: Music2 },
    { id: "new", label: "New releases", icon: Music2 },
  ];

  const singerGroups = useMemo(() => {
    const availableSingers = singers.length ? singers : [...new Map(catalog.map((song) => [song.singerId, { id: song.singerId, name: song.artist, channel_url: "", region: "international", is_featured: true }])).values()];
    return availableSingers.map((singer) => ({ singer, songs: list.filter((song) => song.singerId === singer.id) })).filter((group) => group.songs.length);
  }, [catalog, list, singers]);
  const trendingSongs = useMemo(() => catalog.filter((song) => song.category === "trending"), [catalog]);

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-2 px-4 pb-4 pt-5 sm:px-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="shrink-0 text-primary-foreground"><ArrowLeft className="h-5 w-5" /></Button>
        <span className="grid h-10 w-10 shrink-0 place-items-center border border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground"><Music2 className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-primary-foreground/70">SSC MASTER AI</p><h1 className="truncate text-lg font-black text-primary-foreground">Song &amp; Media</h1></div>
        <Button type="button" variant="ghost" size="icon" aria-label="Music profile" title="Profile" onClick={() => navigate("/profile")} className="shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><UserRound className="h-5 w-5" /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Music source settings" title="Music source" onClick={() => setProviderInfoOpen(true)} className="shrink-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Settings className="h-5 w-5" /></Button>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5">
        <section className="border-b border-border pb-4">
          <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-primary">Official video collection</p><h2 className="text-lg font-black text-foreground">Internet Famous Viral All Songs</h2></div><p className="text-[10px] text-muted-foreground">Verified official embeds</p></div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{catalog.filter((song) => song.isFeatured).map((song) => {
            const active = activeTrack?.id === song.id;
            return <article key={song.id} className="flex min-w-0 items-center gap-3 border border-border p-3"><span className="grid h-11 w-11 shrink-0 place-items-center border border-border bg-muted text-primary"><Music2 className="h-5 w-5" /></span><div className="min-w-0 flex-1"><h3 className="truncate text-xs font-bold text-foreground">{song.title}</h3><p className="truncate text-[10px] text-muted-foreground">{song.artist}</p></div><Button type="button" size="icon" variant={active && playing ? "default" : "outline"} aria-label={`Play ${song.title}`} title="Play official video" onClick={() => startTrack(song)} className="h-9 w-9 shrink-0"><Play className="h-4 w-4" /></Button><Button type="button" size="icon" variant={active && volume === 0 ? "secondary" : "ghost"} aria-label={`${active && volume === 0 ? "Enable" : "Mute"} audio for ${song.title}`} title={active && volume === 0 ? "Enable audio" : "Mute audio"} disabled={!active} onClick={() => setPlayerVolume(volume === 0 ? 80 : 0)} className="h-9 w-9 shrink-0"><span className="sr-only">Audio</span>{active && volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</Button></article>;
          })}</div>
        </section>

        {trendingSongs.length > 0 && <section className="space-y-2 border-b border-border pb-4"><div><p className="text-[10px] font-bold uppercase text-primary">Trending now</p><h2 className="text-base font-black text-foreground">Trending Songs</h2></div><div className="divide-y divide-border">{trendingSongs.map((song) => <article key={song.id} className="flex items-center gap-3 py-2.5"><span className="grid h-10 w-10 shrink-0 place-items-center border border-border bg-muted text-primary"><Play className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{song.title}</p><p className="truncate text-[10px] text-muted-foreground">{song.artist}</p></div><Button type="button" size="icon" variant="outline" aria-label={`Play ${song.title}`} onClick={() => startTrack(song)}><Play className="h-4 w-4" /></Button></article>)}</div></section>}

        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="গান, গায়ক, Album, ভাষা বা Genre খুঁজো" aria-label="গান, গায়ক, Album, ভাষা বা Genre খুঁজো" className="pl-9" /></div>
        <nav className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Music library views">{views.map((item) => <Button key={item.id} type="button" size="sm" variant={view === item.id ? "default" : "outline"} aria-pressed={view === item.id} onClick={() => setView(item.id)} className="shrink-0"><item.icon className="h-4 w-4" />{item.label}</Button>)}</nav>

        {loading && <div className="flex items-center justify-center gap-2 border-y border-border py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />গানের তালিকা আনা হচ্ছে…</div>}
        {!loading && singerGroups.length === 0 && <p className="border-y border-border py-10 text-center text-sm text-muted-foreground">এই বিভাগে এখনো কোনো অনুমোদিত গান নেই।</p>}
        {!loading && singerGroups.map(({ singer, songs }) => (
          <section key={singer.id} className="space-y-2 border-b border-border pb-4" aria-label={`${singer.name} songs`}>
            <header className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center border border-border bg-secondary text-secondary-foreground"><Music2 className="h-6 w-6" /></span><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-muted-foreground">{singer.region === "bangladesh" ? "Bangladesh" : "Official artist"} · {songs.length}টি উপলভ্য</p><h2 className="truncate text-base font-bold text-foreground">{singer.name}</h2></div>{singer.channel_url && <a href={singer.channel_url} target="_blank" rel="noopener noreferrer" aria-label={`${singer.name} official channel`} title="Official channel" className="inline-flex h-9 w-9 items-center justify-center text-primary"><ExternalLink className="h-4 w-4" /></a>}</header>
            <div className="divide-y divide-border">{songs.map((song) => {
              const isPlaying = activeTrack?.id === song.id && playing;
              const isFavorite = favorites.includes(song.id);
              const inPlaylist = playlist.includes(song.id);
              return <article key={song.id} className="flex min-w-0 items-center gap-3 py-2.5"><span className="grid h-11 w-11 shrink-0 place-items-center border border-border bg-muted text-primary"><Music2 className="h-5 w-5" /></span><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold text-foreground">{song.title}</h3><p className="truncate text-[10px] text-muted-foreground">{song.artist} · {song.language?.toUpperCase() ?? "—"}{song.albumName ? ` · ${song.albumName}` : ""}{song.genre ? ` · ${song.genre}` : ""}</p></div><Button type="button" variant={isPlaying ? "default" : "outline"} size="icon" aria-label={`${isPlaying ? "Pause" : "Play"} ${song.title}`} title="Play" onClick={() => startTrack(song)} className="h-9 w-9 shrink-0"><Play className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`${isFavorite ? "Remove" : "Add"} ${song.title} favorite`} aria-pressed={isFavorite} title="Favorite" onClick={() => void toggleFavorite(song.id)} className="h-9 w-9 shrink-0"><Heart className={`h-4 w-4 ${isFavorite ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`${inPlaylist ? "Remove from" : "Add to"} playlist: ${song.title}`} aria-pressed={inPlaylist} title="Playlist" onClick={() => void togglePlaylist(song.id)} className="h-9 w-9 shrink-0"><ListMusic className={`h-4 w-4 ${inPlaylist ? "text-primary" : "text-muted-foreground"}`} /></Button><a href={song.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open official YouTube video: ${song.title}`} title="Open source" className="inline-flex h-9 w-8 shrink-0 items-center justify-center text-muted-foreground"><ExternalLink className="h-4 w-4" /></a></article>;
            })}</div>
          </section>
        ))}
        <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">গান সরাসরি YouTube-এর official player থেকে চলে; কোনো অডিও ফাইল ডাউনলোড বা এখানে রাখা হয় না। নতুন গান কেবল অনুমোদিত official video link দিয়ে যোগ হয়।</p>
      </main>

      <Dialog open={providerInfoOpen} onOpenChange={setProviderInfoOpen}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Music source</DialogTitle><DialogDescription>SSC Reels & Song-এ কোনো অডিও কপি রাখা হয় না।</DialogDescription></DialogHeader><div className="space-y-3 border-y border-border py-4 text-sm"><p className="font-semibold text-foreground">Official YouTube embeds সক্রিয়</p><p className="text-xs leading-relaxed text-muted-foreground">শুধু যাচাই করা official video-র embedded player ব্যবহার করা হয়। API key বা licensed catalog যোগ না হওয়া পর্যন্ত অন্য কোনো গানকে playable হিসেবে দেখানো হবে না।</p><p className="text-xs text-muted-foreground">এই তালিকায় বর্তমানে {catalog.length}টি verified track আছে।</p></div><Button type="button" variant="outline" onClick={() => setProviderInfoOpen(false)} className="w-full">বন্ধ করো</Button></DialogContent>
      </Dialog>
    </AppLayout>
  );
};

export default MusicPage;