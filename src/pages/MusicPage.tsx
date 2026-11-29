import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Heart, ListMusic, Music2, Play, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";
import { TANVEER_EVAN_CHANNEL, TANVEER_EVAN_TRACKS, type AuthorizedTrack } from "@/data/tanveerEvanTracks";

type MusicView = "all" | "favorites" | "recent" | "playlist";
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
  const { track: activeTrack, playTrack } = useMusicPlayer();
  const owner = user?.id ?? "device";
  const favoritesKey = `ssc-music-favorites:${owner}`;
  const recentKey = `ssc-music-recent:${owner}`;
  const playlistKey = `ssc-music-playlist:${owner}`;
  const [favorites, setFavorites] = useState<string[]>(() => readIds(favoritesKey));
  const [recent, setRecent] = useState<string[]>(() => readIds(recentKey));
  const [playlist, setPlaylist] = useState<string[]>(() => readIds(playlistKey));
  const [view, setView] = useState<MusicView>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setFavorites(readIds(favoritesKey));
    setRecent(readIds(recentKey));
    setPlaylist(readIds(playlistKey));
  }, [favoritesKey, playlistKey, recentKey]);

  useEffect(() => {
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(favorites));
      localStorage.setItem(recentKey, JSON.stringify(recent));
      localStorage.setItem(playlistKey, JSON.stringify(playlist));
    } catch { /* Keep the current music session usable if storage is unavailable. */ }
  }, [favorites, favoritesKey, playlist, playlistKey, recent, recentKey]);

  const list = useMemo(() => {
    const ids = view === "favorites" ? favorites : view === "recent" ? recent : view === "playlist" ? playlist : null;
    const source = ids ? ids.map((id) => TANVEER_EVAN_TRACKS.find((item) => item.id === id)).filter((item): item is AuthorizedTrack => Boolean(item)) : TANVEER_EVAN_TRACKS;
    const term = query.trim().toLocaleLowerCase();
    return source.filter((item) => !term || `${item.title} ${item.artist}`.toLocaleLowerCase().includes(term));
  }, [favorites, playlist, query, recent, view]);

  const startTrack = (selected: AuthorizedTrack) => {
    playTrack(selected);
    setRecent((current) => [selected.id, ...current.filter((id) => id !== selected.id)].slice(0, 30));
  };

  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [id, ...current]);
  const togglePlaylist = (id: string) => setPlaylist((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]);

  const views: Array<{ id: MusicView; label: string; icon: typeof Music2 }> = [
    { id: "all", label: "সব গান", icon: Music2 },
    { id: "favorites", label: "পছন্দের", icon: Heart },
    { id: "recent", label: "সম্প্রতি", icon: Play },
    { id: "playlist", label: "আমার Playlist", icon: ListMusic },
  ];

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-3 px-5 pb-5 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-primary-foreground/70">Home Song & Media</p><h1 className="text-xl font-bold text-primary-foreground">Tanveer Evan</h1></div>
        <a href={TANVEER_EVAN_CHANNEL} target="_blank" rel="noopener noreferrer" aria-label="Official Tanveer Evan YouTube channel" className="inline-flex h-9 w-9 items-center justify-center text-primary-foreground"><ExternalLink className="h-4 w-4" /></a>
      </header>

      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5">
        <section className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex min-w-0 items-center gap-3"><span className="flex h-14 w-14 shrink-0 items-center justify-center border border-border bg-secondary text-secondary-foreground"><Music2 className="h-7 w-7" /></span><div className="min-w-0"><p className="text-xs font-semibold text-muted-foreground">Singer · Songwriter</p><h2 className="truncate text-lg font-bold text-foreground">Tanveer Evan</h2><p className="text-xs text-muted-foreground">{TANVEER_EVAN_TRACKS.length}টি অফিসিয়াল YouTube ভিডিও</p></div></div>
          <a href={TANVEER_EVAN_CHANNEL} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-semibold text-primary">YouTube channel</a>
        </section>

        <nav className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Music library views">
          {views.map((item) => <Button key={item.id} type="button" size="sm" variant={view === item.id ? "default" : "outline"} aria-pressed={view === item.id} onClick={() => setView(item.id)} className="shrink-0"><item.icon className="h-4 w-4" />{item.label}</Button>)}
        </nav>

        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="গান খুঁজো" aria-label="গান খুঁজো" className="pl-9" /></div>

        <section className="divide-y divide-border" aria-label="Tanveer Evan song list">
          {list.map((song) => {
            const isPlaying = activeTrack?.id === song.id;
            const isFavorite = favorites.includes(song.id);
            const inPlaylist = playlist.includes(song.id);
            return (
              <article key={song.id} className="flex items-center gap-3 py-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-border bg-muted"><Music2 className="h-5 w-5 text-primary" /></div>
                <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold text-foreground">{song.title}</h3><p className="text-xs text-muted-foreground">{song.artist}</p></div>
                <Button type="button" variant={isPlaying ? "default" : "outline"} size="icon" aria-label={`Play ${song.title}`} title="Play" onClick={() => startTrack(song)}><Play className="h-4 w-4" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`${isFavorite ? "Remove" : "Add"} ${song.title} favorite`} aria-pressed={isFavorite} title="Favorite" onClick={() => toggleFavorite(song.id)}><Heart className={`h-4 w-4 ${isFavorite ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`${inPlaylist ? "Remove from" : "Add to"} playlist: ${song.title}`} aria-pressed={inPlaylist} title="Playlist" onClick={() => togglePlaylist(song.id)}><ListMusic className={`h-4 w-4 ${inPlaylist ? "text-primary" : "text-muted-foreground"}`} /></Button>
                <a href={song.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open official YouTube video: ${song.title}`} title="Open on YouTube" className="inline-flex h-9 w-9 items-center justify-center text-muted-foreground"><ExternalLink className="h-4 w-4" /></a>
              </article>
            );
          })}
          {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">এই তালিকায় এখনো কোনো গান নেই।</p>}
        </section>
        <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">গান সরাসরি YouTube-এর এমবেড প্লেয়ার থেকে চলে; কোনো অডিও ফাইল এখানে রাখা হয় না।</p>
      </main>
    </AppLayout>
  );
};

export default MusicPage;