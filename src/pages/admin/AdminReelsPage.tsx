import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Check, Clapperboard, ExternalLink, FileVideo2, Loader2, Music2, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import AdminMusicCatalogManager from "@/components/admin/AdminMusicCatalogManager";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { isOfficialYoutubeTrack } from "@/data/tanveerEvanTracks";
import { parseYouTubeVideoId } from "@/lib/youtubeVideoId";
import { useSocialMediaUrls } from "@/hooks/useSocialMediaUrls";

type Report = Database["public"]["Tables"]["reels_reports"]["Row"];
type Video = Database["public"]["Tables"]["reels_videos"]["Row"] & { creatorName: string; signedUrl: string | null };
type Song = Database["public"]["Tables"]["music_songs"]["Row"] & { singerName: string };
type Singer = Database["public"]["Tables"]["music_singers"]["Row"];
type Album = Database["public"]["Tables"]["music_albums"]["Row"];
type AdminView = "reports" | "videos" | "music";

const AdminReelsPage = () => {
  const mediaUrlFor = useSocialMediaUrls();
  const [view, setView] = useState<AdminView>("reports");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [singers, setSingers] = useState<Singer[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [profileCount, setProfileCount] = useState(0);
  const [singerName, setSingerName] = useState("");
  const [channelUrl, setChannelUrl] = useState("");
  const [region, setRegion] = useState("international");
  const [albumName, setAlbumName] = useState("");
  const [albumSingerId, setAlbumSingerId] = useState("");
  const [albumSourceUrl, setAlbumSourceUrl] = useState("");
  const [songSingerId, setSongSingerId] = useState("");
  const [songAlbumId, setSongAlbumId] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [videoId, setVideoId] = useState("");
  const [language, setLanguage] = useState("bn");
  const [songCategory, setSongCategory] = useState("new");
  const [songGenre, setSongGenre] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [reportResult, videoResult, singerResult, songResult, albumResult, profileResult] = await Promise.all([
      supabase.from("reels_reports").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("reels_videos").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("music_singers").select("*").order("name"),
      supabase.from("music_songs").select("*").order("created_at", { ascending: false }),
      supabase.from("music_albums").select("*").order("created_at", { ascending: false }),
      supabase.from("reels_profiles").select("user_id", { count: "exact", head: true }),
    ]);
    const singerRows = (singerResult.data ?? []) as Singer[];
    const singerMap = new Map(singerRows.map((singer) => [singer.id, singer.name]));
    const songRows = songResult.data ?? [];
    const profiles = await supabase.from("reels_profiles").select("user_id, full_name").in("user_id", [...new Set((videoResult.data ?? []).map((video) => video.user_id))]);
    const nameMap = new Map((profiles.data ?? []).map((creator) => [creator.user_id, creator.full_name]));
    const enrichedVideos = await Promise.all((videoResult.data ?? []).map(async (video) => {
      const signedUrl = await mediaUrlFor(video.storage_path);
      return { ...video, creatorName: nameMap.get(video.user_id) ?? "SSC Creator", signedUrl };
    }));
    setReports(reportResult.data ?? []);
    setVideos(enrichedVideos);
    setSingers(singerRows);
    setAlbums((albumResult.data ?? []) as Album[]);
    setSongs(songRows.map((song) => ({ ...song, singerName: singerMap.get(song.singer_id) ?? "Unknown artist" })));
    setProfileCount(profileResult.count ?? 0);
    if (!songSingerId && singerRows[0]) setSongSingerId(singerRows[0].id);
    if (!albumSingerId && singerRows[0]) setAlbumSingerId(singerRows[0].id);
    setLoading(false);
  }, [albumSingerId, songSingerId]);

  useEffect(() => { void load(); }, [load]);

  const openReports = useMemo(() => reports.filter((report) => report.status === "open"), [reports]);

  const updateReport = async (report: Report, status: "reviewed" | "dismissed") => {
    const { error } = await supabase.from("reels_reports").update({ status }).eq("id", report.id);
    if (error) toast.error("Report-ի অবস্থা বদলানো যায়নি");
    else {
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, status } : item));
      toast.success(status === "reviewed" ? "Report পর্যালোচনা হয়েছে" : "Report বন্ধ হয়েছে");
    }
  };

  const toggleVideoVisibility = async (video: Video) => {
    const nextStatus = video.status === "published" ? "hidden" : "published";
    const { error } = await supabase.from("reels_videos").update({ status: nextStatus }).eq("id", video.id);
    if (error) toast.error("ভিডিওর অবস্থা বদলানো যায়নি");
    else {
      setVideos((current) => current.map((item) => item.id === video.id ? { ...item, status: nextStatus } : item));
      toast.success(nextStatus === "hidden" ? "ভিডিও Feed থেকে লুকানো হয়েছে" : "ভিডিও আবার প্রকাশিত হয়েছে");
    }
  };

  const addSinger = async (event: FormEvent) => {
    event.preventDefault();
    if (!singerName.trim() || !channelUrl.startsWith("https://www.youtube.com/") && !channelUrl.startsWith("https://youtube.com/")) {
      toast.error("নাম এবং official YouTube channel link দাও");
      return;
    }
    const id = singerName.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (id.length < 2) {
      toast.error("Artist নাম থেকে একটি ID তৈরি করা যায়নি");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("music_singers").insert({ id, name: singerName.trim(), channel_url: channelUrl.trim(), region });
    if (error) toast.error("Artist যোগ হয়নি—ID আগে থেকেই থাকতে পারে");
    else {
      setSingerName("");
      setChannelUrl("");
      toast.success("Official artist যোগ হয়েছে");
      await load();
    }
    setSaving(false);
  };

  const addAlbum = async (event: FormEvent) => {
    event.preventDefault();
    if (!albumName.trim() || !albumSingerId || (albumSourceUrl && !albumSourceUrl.startsWith("https://www.youtube.com/"))) {
      toast.error("Album-এর নাম, Artist এবং official YouTube link যাচাই করো");
      return;
    }
    const id = albumName.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (id.length < 2) {
      toast.error("Album নাম থেকে ID তৈরি করা যায়নি");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("music_albums").insert({
      id,
      singer_id: albumSingerId,
      name: albumName.trim(),
      source_url: albumSourceUrl.trim() || null,
    });
    if (error) toast.error("Album যোগ হয়নি—ID আগে থেকেই থাকতে পারে");
    else {
      setAlbumName("");
      setAlbumSourceUrl("");
      toast.success("Album যোগ হয়েছে");
      await load();
    }
    setSaving(false);
  };

  const addSong = async (event: FormEvent) => {
    event.preventDefault();
    const safeVideoId = parseYouTubeVideoId(videoId);
    if (!songTitle.trim() || !songSingerId || !safeVideoId) {
      toast.error("গানের নাম, Artist এবং সঠিক YouTube video link দাও");
      return;
    }
    const song = { id: safeVideoId, videoId: safeVideoId, sourceUrl: `https://www.youtube.com/watch?v=${safeVideoId}` };
    if (!isOfficialYoutubeTrack(song)) {
      toast.error("এই YouTube link-টি যাচাই করা যায়নি");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("music_songs").insert({
      id: safeVideoId,
      singer_id: songSingerId,
      title: songTitle.trim(),
      video_id: safeVideoId,
      source_url: song.sourceUrl,
      language,
      genre: songGenre.trim() || null,
      category: songCategory,
      is_featured: songCategory === "famous",
      is_active: true,
      album_id: songAlbumId || null,
    });
    if (error) toast.error("Official track যোগ হয়নি—Video ID আগে থেকেই থাকতে পারে");
    else {
      setSongTitle("");
      setVideoId("");
      setSongCategory("new");
      setSongGenre("");
      setSongAlbumId("");
      toast.success("Official YouTube track যোগ হয়েছে");
      await load();
    }
    setSaving(false);
  };

  const changeSongStatus = async (song: Song) => {
    const { error } = await supabase.from("music_songs").update({ is_active: !song.is_active }).eq("id", song.id);
    if (error) toast.error("Track status বদলানো যায়নি");
    else setSongs((current) => current.map((item) => item.id === song.id ? { ...item, is_active: !item.is_active } : item));
  };

  return (
    <AdminLayout>
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5">
        <header className="flex items-center gap-3 border-b border-border pb-4"><span className="grid h-11 w-11 place-items-center border border-primary/20 bg-primary/10 text-primary"><Clapperboard className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="text-[10px] font-semibold text-muted-foreground">SUPER ADMIN · COMMUNITY TOOLS</p><h1 className="text-xl font-black text-foreground">SSC Reels & Song</h1></div></header>
        <div className="grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-center"><Metric icon={<Users className="h-4 w-4" />} label="Reels IDs" value={profileCount} /><Metric icon={<FileVideo2 className="h-4 w-4" />} label="Videos" value={videos.length} /><Metric icon={<ShieldAlert className="h-4 w-4" />} label="Open reports" value={openReports.length} /></div>
        <nav className="grid grid-cols-3 border-b border-border" aria-label="Admin Reels sections">{([["reports", "Reports", ShieldAlert], ["videos", "Videos", Clapperboard], ["music", "Music", Music2]] as const).map(([key, label, Icon]) => <Button key={key} type="button" variant="ghost" aria-pressed={view === key} onClick={() => setView(key)} className={`h-12 flex-col gap-1 rounded-none text-[10px] ${view === key ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{label}</Button>)}</nav>

        {loading && <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />তথ্য আনা হচ্ছে…</div>}
        {!loading && view === "reports" && <section className="divide-y divide-border" aria-label="Reels reports">{reports.length ? reports.map((report) => <article key={report.id} className="space-y-2 py-4"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-foreground">{report.target_type} · {report.status}</span><span className="ml-auto text-[10px] text-muted-foreground">{new Date(report.created_at).toLocaleString("bn-BD")}</span></div><p className="text-sm text-foreground">{report.reason}</p><p className="break-all text-[10px] text-muted-foreground">Reporter {report.reporter_id.slice(0, 8)} · Target {report.target_id}</p>{report.status === "open" && <div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => void updateReport(report, "reviewed")}><Check className="h-4 w-4" />পর্যালোচনা হয়েছে</Button><Button type="button" size="sm" variant="ghost" onClick={() => void updateReport(report, "dismissed")}>বন্ধ করো</Button></div>}</article>) : <p className="py-10 text-center text-sm text-muted-foreground">কোনো Report নেই।</p>}</section>}

        {!loading && view === "videos" && <section className="divide-y divide-border" aria-label="Reels video moderation">{videos.length ? videos.map((video) => <article key={video.id} className="flex flex-wrap items-start gap-3 py-4">{video.signedUrl ? <video src={video.signedUrl} controls playsInline preload="metadata" className="aspect-[9/14] max-h-56 w-32 bg-muted object-contain" /> : <span className="grid h-36 w-28 place-items-center bg-muted text-muted-foreground"><FileVideo2 className="h-6 w-6" /></span>}<div className="min-w-0 flex-1"><p className="text-xs font-bold text-foreground">{video.creatorName} · {video.status}</p><p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">{video.caption || "No caption"}</p><p className="mt-1 text-[10px] text-muted-foreground">{video.privacy} · {new Date(video.created_at).toLocaleDateString("bn-BD")}</p><Button type="button" size="sm" variant={video.status === "published" ? "destructive" : "outline"} onClick={() => void toggleVideoVisibility(video)} className="mt-3">{video.status === "published" ? "Feed থেকে লুকাও" : "আবার প্রকাশ করো"}</Button></div></article>) : <p className="py-10 text-center text-sm text-muted-foreground">কোনো Reels ভিডিও নেই।</p>}</section>}

        {!loading && view === "music" && <section className="space-y-5" aria-label="Official music library management"><p className="border-y border-border py-3 text-xs leading-relaxed text-muted-foreground">শুধু official YouTube video embed-এর গানের তথ্য যোগ করো। এখানে অডিও upload বা API secret রাখা হয় না।</p><div className="grid gap-6 lg:grid-cols-3"><form onSubmit={(event) => void addSinger(event)} className="space-y-3 border-b border-border pb-5 lg:border-r lg:border-b-0 lg:pr-5"><h2 className="text-sm font-bold text-foreground">Official Artist যোগ করো</h2><Input value={singerName} onChange={(event) => setSingerName(event.target.value)} maxLength={80} placeholder="Artist নাম" aria-label="Artist name" /><Input value={channelUrl} onChange={(event) => setChannelUrl(event.target.value)} placeholder="https://www.youtube.com/@..." aria-label="Official YouTube channel" /><label className="block space-y-1 text-xs font-semibold text-foreground">Region<select value={region} onChange={(event) => setRegion(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="international">International</option><option value="bangladesh">Bangladesh</option><option value="india">India</option></select></label><Button type="submit" disabled={saving || !singerName.trim() || !channelUrl.trim()} className="w-full">Artist যোগ করো</Button></form><form onSubmit={(event) => void addAlbum(event)} className="space-y-3 border-b border-border pb-5 lg:border-r lg:border-b-0 lg:pr-5"><h2 className="text-sm font-bold text-foreground">Album যোগ করো</h2><Input value={albumName} onChange={(event) => setAlbumName(event.target.value)} maxLength={100} placeholder="Album নাম" aria-label="Album name" /><label className="block space-y-1 text-xs font-semibold text-foreground">Artist<select value={albumSingerId} onChange={(event) => setAlbumSingerId(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="">Artist বেছে নাও</option>{singers.map((singer) => <option key={singer.id} value={singer.id}>{singer.name}</option>)}</select></label><Input value={albumSourceUrl} onChange={(event) => setAlbumSourceUrl(event.target.value)} placeholder="Official YouTube album link · optional" aria-label="Official album source" /><Button type="submit" disabled={saving || !albumName.trim() || !albumSingerId} className="w-full">Album যোগ করো</Button></form><form onSubmit={(event) => void addSong(event)} className="space-y-3"><h2 className="text-sm font-bold text-foreground">Official Video যোগ করো</h2><Input value={songTitle} onChange={(event) => setSongTitle(event.target.value)} maxLength={120} placeholder="গানের নাম" aria-label="Song title" /><label className="block space-y-1 text-xs font-semibold text-foreground">Artist<select value={songSingerId} onChange={(event) => setSongSingerId(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="">Artist বেছে নাও</option>{singers.map((singer) => <option key={singer.id} value={singer.id}>{singer.name}</option>)}</select></label><label className="block space-y-1 text-xs font-semibold text-foreground">Album<select value={songAlbumId} onChange={(event) => setSongAlbumId(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="">No album</option>{albums.filter((album) => album.singer_id === songSingerId).map((album) => <option key={album.id} value={album.id}>{album.name}</option>)}</select></label><Input value={videoId} onChange={(event) => setVideoId(event.target.value)} maxLength={2048} placeholder="https://www.youtube.com/watch?v=…" aria-label="YouTube song link" /><label className="block space-y-1 text-xs font-semibold text-foreground">Language<select value={language} onChange={(event) => setLanguage(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="bn">বাংলা</option><option value="hi">Hindi</option><option value="en">English</option></select></label><Input value={songGenre} onChange={(event) => setSongGenre(event.target.value)} maxLength={60} placeholder="Genre · optional" aria-label="Song genre" /><label className="block space-y-1 text-xs font-semibold text-foreground">Category<select value={songCategory} onChange={(event) => setSongCategory(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="new">New release</option><option value="famous">Famous</option><option value="trending">Trending</option></select></label><Button type="submit" disabled={saving || !songTitle.trim() || !songSingerId || !parseYouTubeVideoId(videoId)} className="w-full">Official Song যোগ করো</Button></form></div><div className="divide-y divide-border border-y border-border">{songs.map((song) => <article key={song.id} className="flex items-center gap-3 py-3"><span className="grid h-10 w-10 shrink-0 place-items-center border border-border bg-muted text-primary"><Music2 className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-foreground">{song.title}</p><p className="truncate text-[10px] text-muted-foreground">{song.singerName} · {song.language.toUpperCase()} · {song.category}{song.genre ? ` · ${song.genre}` : ""} · {song.is_active ? "Active" : "Hidden"}</p></div><a href={song.source_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${song.title} on YouTube`} title="Open official source" className="inline-flex h-9 w-9 items-center justify-center text-muted-foreground"><ExternalLink className="h-4 w-4" /></a><Button type="button" size="sm" variant={song.is_active ? "outline" : "default"} onClick={() => void changeSongStatus(song)}>{song.is_active ? "Hide" : "Show"}</Button></article>)}</div><AdminMusicCatalogManager /></section>}
      </main>
    </AdminLayout>
  );
};

const Metric = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) => <div className="space-y-1 py-1"><span className="mx-auto flex items-center justify-center gap-1 text-[10px] text-muted-foreground">{icon}{label}</span><p className="text-lg font-bold text-foreground">{value}</p></div>;

export default AdminReelsPage;